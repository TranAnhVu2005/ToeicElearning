package com.ctu_cit_nienLuanNganh.toeicLearning.module.media;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.service.CloudinaryService;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.media.service.ExamMediaAssetService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.service.LoginRateLimitService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import jakarta.servlet.http.HttpServletRequest;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.concurrent.TimeUnit;

/**
 * Controller tiếp nhận upload và phát file media (/api/media).
 * Mặc định chỉ ADMIN hoặc TEACHER mới được tải file lên qua CloudinaryService và đăng ký vào ExamMediaAssetService.
 */
@RestController
@RequestMapping("/api/media")
@PreAuthorize("hasAnyRole('ADMIN', 'TEACHER')")
@RequiredArgsConstructor
public class MediaController {
    private final CloudinaryService cloudinaryService;
    private final ExamMediaAssetService examMediaAssetService;
    private final LoginRateLimitService rateLimitService;

    /**
     * Tải ảnh/audio lên cho đề thi hoặc lớp học (giới hạn 30 lần/IP, 20 lần/user trong cửa sổ rate limit).
     * - privateExamMedia = true: upload ở chế độ authenticated (riêng tư cho câu hỏi/đề VIP) và lưu vết vào DB;
     *   nếu bước lưu DB lỗi thì xóa luôn file vừa đẩy lên Cloudinary để tránh file mồ côi.
     * - privateExamMedia = false: upload công khai (ví dụ ảnh bìa đề thi, ảnh bìa lớp học).
     */
    @PostMapping(value = "/upload",consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadMedia(
            @RequestParam("file") MultipartFile file,
            @RequestParam("folder") String folder,
            @RequestParam(defaultValue = "false") boolean privateExamMedia,
            @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest
    )
    {
        String clientIp = httpRequest.getRemoteAddr();
        rateLimitService.checkAllowed("media-upload", clientIp, currentUser.getId(), 30, 20);
        rateLimitService.recordAttempt("media-upload", clientIp, currentUser.getId(), 30, 20);
        if (privateExamMedia) {
            CloudinaryService.PrivateMediaUpload uploaded = cloudinaryService.uploadPrivateExamMedia(file, folder);
            // Trên Cloudinary, file audio được quản lý dưới resourceType = "video".
            String resourceType = folder.endsWith("/audios") ? "video" : "image";
            try {
                examMediaAssetService.registerUpload(currentUser, uploaded, resourceType);
            } catch (RuntimeException exception) {
                cloudinaryService.deletePrivateExamMedia(uploaded.publicId(), resourceType);
                throw exception;
            }
            return ResponseEntity.ok(ApiResponse.success("Tải lên media riêng tư thành công", Map.of(
                    "url", uploaded.url(), "publicId", uploaded.publicId(), "format", uploaded.format(),
                    "deliveryType", uploaded.deliveryType())));
        }
        String fileUrl = cloudinaryService.uploadFile(file, folder);
        return ResponseEntity.ok(ApiResponse.success("Tải lên media thành công", Map.of("url",fileUrl)));
    }

    /**
     * Phát file media lưu ở thư mục local (chỉ dùng cho media công khai khi chạy local storage).
     * Dù gắn permitAll() để hiển thị ảnh bìa công khai, hàm vẫn trích xuất publicId và chặn cứng
     * các file đã đăng ký deliveryType = "authenticated" để không làm lộ audio/ảnh đề thi riêng tư.
     */
    @GetMapping("/local/**")
    @PreAuthorize("permitAll()")
    public ResponseEntity<byte[]> serveLocalMedia(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String prefix = "/api/media/local/";
        int index = uri == null ? -1 : uri.indexOf(prefix);
        if (index < 0) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        String relativePath = uri.substring(index + prefix.length());
        String publicId = relativePath;
        int extensionIndex = publicId.lastIndexOf('.');
        if (extensionIndex > publicId.lastIndexOf('/')) {
            publicId = publicId.substring(0, extensionIndex);
        }
        if (examMediaAssetService.isRegisteredPrivateAsset(publicId)) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        Path file = cloudinaryService.resolveLocalMediaFile(relativePath);
        try {
            byte[] content = Files.readAllBytes(file);
            MediaType contentType = resolveMediaType(relativePath);
            return ResponseEntity.ok()
                    .contentType(contentType)
                    .cacheControl(CacheControl.maxAge(1, TimeUnit.DAYS).cachePublic())
                    .body(content);
        } catch (IOException exception) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
    }

    private MediaType resolveMediaType(String relativePath) {
        String lower = relativePath.toLowerCase(java.util.Locale.ROOT);
        if (lower.endsWith(".png")) return MediaType.IMAGE_PNG;
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return MediaType.IMAGE_JPEG;
        if (lower.endsWith(".mp3")) return MediaType.valueOf("audio/mpeg");
        if (lower.endsWith(".wav")) return MediaType.valueOf("audio/wav");
        if (lower.endsWith(".m4a")) return MediaType.valueOf("audio/mp4");
        return MediaType.APPLICATION_OCTET_STREAM;
    }
}
