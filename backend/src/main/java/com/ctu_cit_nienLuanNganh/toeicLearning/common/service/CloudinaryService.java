package com.ctu_cit_nienLuanNganh.toeicLearning.common.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.ConnectException;
import java.net.NoRouteToHostException;
import java.net.SocketException;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.net.UnknownHostException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.Instant;
import java.util.Iterator;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Service trung tâm quản lý upload, ký URL tải xuống ngắn hạn và dọn asset trên Cloudinary
 * (kèm phương án lưu tạm cục bộ {@code uploads/} khi gặp sự cố mạng/DNS với media thường).
 *
 * Phân tách 3 nhóm lưu trữ rõ ràng:
 * 1) Ảnh/audio công khai (avatar, ảnh bìa đề, media đề miễn phí): {@code resource_type} là {@code image}/{@code video}.
 * 2) Tài liệu/bài nộp PDF trong lớp học: {@code resource_type="raw"}, {@code type="private"}, ký link hết hạn sau 5 phút (300 giây).
 * 3) Media đề thi riêng tư/trả phí: {@code type="authenticated"}, ký link hết hạn sau 2 giờ (7200 giây).
 */
@Service
@RequiredArgsConstructor
@Slf4j
@SuppressWarnings("unchecked")
public class CloudinaryService {
    private static final Pattern VERSION_SEGMENT = Pattern.compile("v[0-9]+");
    private static final String APP_FOLDER_PREFIX = "Resource/toeic-learning/";
    private static final Path LOCAL_UPLOAD_ROOT = Paths.get("uploads").toAbsolutePath().normalize();
    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;
    private static final long MAX_AUDIO_BYTES = 20L * 1024 * 1024;
    private static final long MAX_CLASS_PDF_BYTES = 10L * 1024 * 1024;
    // Thời hạn link tải PDF lớp học: 5 phút
    private static final long PRIVATE_DOWNLOAD_TTL_SECONDS = 300;
    // Thời hạn link media đề thi riêng tư/VIP: 2 giờ (đủ thời lượng làm bài Full Test 120 phút)
    private static final long EXAM_MEDIA_DOWNLOAD_TTL_SECONDS = 7200;
    private final Cloudinary cloudinary;

    @Value("${cloudinary.cloud-name}")
    private String cloudName;

    @Value("${cloudinary.api-key}")
    private String apiKey;

    @Value("${cloudinary.api-secret}")
    private String apiSecret;

    /**
     * Upload ảnh hoặc audio công khai lên Cloudinary (ví dụ avatar, ảnh bìa, media đề miễn phí).
     * Kiểm tra định dạng/magic bytes qua {@link #validateUpload}, thử lại 1 lần nếu lỗi mạng/DNS,
     * và nếu vẫn mất kết nối mạng thì fallback lưu file vào thư mục {@code uploads/} local.
     */
    public String uploadFile(MultipartFile file, String folder) {
        requireCloudinaryConfiguration();
        if(file == null || file.isEmpty()){
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        byte[] bytes = validateUpload(file, folder);

        try{
            Map<?,?> params = ObjectUtils.asMap(
                    "folder", folder,
                    // Cloudinary gộp audio vào resource_type "video"
                    "resource_type", folder.endsWith("/audios") ? "video" : "image"
            );

            Map<?, ?> uploadResult = uploadWithRetry(bytes, params);
            Object secureUrlValue = uploadResult.get("secure_url");
            if (!(secureUrlValue instanceof String secureUrl)
                    || !secureUrl.startsWith("https://res.cloudinary.com/")) {
                throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
            }
            return secureUrl;
        }
        catch (AppException exception) {
            throw exception;
        }
        catch (Exception exception){
            String failureReason = classifyCloudinaryFailure(exception);
            log.warn("Cloudinary upload failed (folder={}, exceptionType={}, causeType={}, configComplete={}, reason={}).",
                    folder,
                    exception.getClass().getSimpleName(),
                    exception.getCause() == null ? "none" : exception.getCause().getClass().getSimpleName(),
                    hasCloudinaryConfiguration(), failureReason);
            if (isNetworkOrDnsFailure(exception)) {
                return saveLocalMediaFallback(bytes, folder);
            }
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    // Thử upload tối đa 2 lần nếu gặp lỗi mạng hoặc DNS tạm thời
    private Map<?, ?> uploadWithRetry(byte[] bytes, Map<?, ?> params) throws Exception {
        Exception lastException = null;
        for (int attempt = 1; attempt <= 2; attempt++) {
            try {
                return cloudinary.uploader().upload(bytes, params);
            } catch (Exception exception) {
                lastException = exception;
                if (!isNetworkOrDnsFailure(exception) || attempt == 2) {
                    throw exception;
                }
            }
        }
        throw lastException;
    }

    // Duyệt chuỗi cause tối đa 5 tầng để nhận diện lỗi kết nối mạng, timeout hoặc DNS
    private boolean isNetworkOrDnsFailure(Throwable throwable) {
        Throwable current = throwable;
        for (int depth = 0; current != null && depth < 5; depth++, current = current.getCause()) {
            if (current instanceof UnknownHostException
                    || current instanceof ConnectException
                    || current instanceof NoRouteToHostException
                    || current instanceof SocketTimeoutException
                    || current instanceof SocketException) {
                return true;
            }
            String reason = classifyCloudinaryFailure(current instanceof Exception ex ? ex : new Exception(current));
            if ("network_connection".equals(reason) || "provider_timeout".equals(reason)) {
                return true;
            }
        }
        return false;
    }

    // Lưu dự phòng file vào thư mục uploads/ local khi mất mạng/DNS tới Cloudinary
    private String saveLocalMediaFallback(byte[] bytes, String folder) {
        try {
            String ext = detectExtension(bytes, folder.endsWith("/audios"));
            String relativePath = folder + "/" + UUID.randomUUID() + "." + ext;
            Path targetFile = LOCAL_UPLOAD_ROOT.resolve(relativePath).normalize();
            if (!targetFile.startsWith(LOCAL_UPLOAD_ROOT)) {
                throw new AppException(ErrorCode.VALIDATION_ERROR);
            }
            Files.createDirectories(targetFile.getParent());
            Files.write(targetFile, bytes);
            String url = buildLocalMediaUrl(relativePath);
            log.info("Stored media via local fallback due to network/DNS outage (path={}).", relativePath);
            return url;
        } catch (AppException exception) {
            throw exception;
        } catch (IOException exception) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    // Suy ra phần mở rộng chuẩn từ magic bytes thay vì tin tên file gốc của client
    private String detectExtension(byte[] bytes, boolean audio) {
        if (audio) {
            if (isWav(bytes)) return "wav";
            if (isM4a(bytes)) return "m4a";
            return "mp3";
        }
        if (startsWith(bytes, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A)) {
            return "png";
        }
        return "jpg";
    }

    // Tạo URL công khai trỏ tới endpoint phục vụ media cục bộ (/api/media/local/...)
    public String buildLocalMediaUrl(String relativePath) {
        try {
            return ServletUriComponentsBuilder.fromCurrentContextPath()
                    .path("/api/media/local/")
                    .path(relativePath)
                    .toUriString();
        } catch (Exception ignored) {
            return "http://localhost:8080/api/media/local/" + relativePath;
        }
    }

    // Giải quyết đường dẫn file cục bộ theo whitelist regex và chặn path traversal (..)
    public Path resolveLocalMediaFile(String relativePath) {
        if (relativePath == null || !relativePath.startsWith(APP_FOLDER_PREFIX)
                || !relativePath.matches("Resource/toeic-learning/[A-Za-z0-9/_-]+\\.(jpg|png|mp3|wav|m4a)")
                || relativePath.contains("..") || relativePath.contains("//")) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        Path target = LOCAL_UPLOAD_ROOT.resolve(relativePath).normalize();
        if (!target.startsWith(LOCAL_UPLOAD_ROOT) || !Files.isRegularFile(target)) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        return target;
    }

    private void requireCloudinaryConfiguration() {
        if (!hasCloudinaryConfiguration()) {
            log.error("Cloudinary upload unavailable: required server configuration is incomplete (cloudNameSet={}, apiKeySet={}, apiSecretSet={}).",
                    isConfigured(cloudName), isConfigured(apiKey), isConfigured(apiSecret));
            throw new AppException(ErrorCode.MEDIA_STORAGE_NOT_CONFIGURED);
        }
    }

    private boolean hasCloudinaryConfiguration() {
        return isConfigured(cloudName) && isConfigured(apiKey) && isConfigured(apiSecret);
    }

    private boolean isConfigured(String value) {
        return value != null && !value.isBlank();
    }

    // Phân loại nguyên nhân lỗi Cloudinary để ghi log chẩn đoán mà không lộ secret
    private String classifyCloudinaryFailure(Exception exception) {
        Throwable current = exception;
        for (int depth = 0; current != null && depth < 4; depth++, current = current.getCause()) {
            if (current instanceof UnknownHostException
                    || current instanceof ConnectException
                    || current instanceof NoRouteToHostException
                    || current instanceof SocketException) {
                return "network_connection";
            }
            if (current instanceof SocketTimeoutException) {
                return "provider_timeout";
            }
            String message = current.getMessage();
            if (message == null) continue;
            String normalized = message.toLowerCase(java.util.Locale.ROOT);
            if (normalized.contains("invalid signature") || normalized.contains("signature mismatch")) return "invalid_credentials_or_signature";
            if (normalized.contains("api_key") || normalized.contains("api key")) return "api_key_rejected";
            if (normalized.contains("cloud name") || normalized.contains("cloud_name")) return "cloud_name_rejected";
            if (normalized.contains("timeout") || normalized.contains("timed out")) return "provider_timeout";
            if (normalized.contains("connect") || normalized.contains("unknownhost") || normalized.contains("unreachable")) return "network_connection";
            if (normalized.contains("unauthorized") || normalized.contains("forbidden")) return "provider_auth_rejected";
        }
        return "provider_or_network_error";
    }

    /**
     * Upload tài liệu hoặc bài nộp PDF của lớp học lên Cloudinary dưới dạng {@code resource_type=raw, type=private}.
     * Sau khi upload, kiểm tra lại metadata trả về đúng là private raw asset trong đúng folder; nếu lệch thì xóa ngay.
     */
    public PrivatePdfUpload uploadPrivateClassPdf(MultipartFile file, String folder) {
        requireCloudinaryConfiguration();
        byte[] bytes = readAndValidateClassPdf(file, folder);
        String publicId = folder + "/" + UUID.randomUUID() + ".pdf";
        try {
            Map<?, ?> uploadResult = cloudinary.uploader().upload(bytes, ObjectUtils.asMap(
                    "public_id", publicId,
                    "resource_type", "raw",
                    "type", "private",
                    "use_filename", false,
                    "unique_filename", true,
                    "overwrite", false
            ));
            String secureUrl = String.valueOf(uploadResult.get("secure_url"));
            String storedPublicId = String.valueOf(uploadResult.get("public_id"));
            boolean privateRawAsset = "private".equals(uploadResult.get("type"))
                    && "raw".equals(uploadResult.get("resource_type"));
            if (!secureUrl.startsWith("https://res.cloudinary.com/") || storedPublicId.isBlank()
                    || !storedPublicId.startsWith(folder + "/") || !privateRawAsset) {
                if (secureUrl.startsWith("https://res.cloudinary.com/")) deleteFileByUrl(secureUrl);
                throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
            }
            return new PrivatePdfUpload(secureUrl, storedPublicId, bytes.length,
                    sanitizeFileName(file.getOriginalFilename()));
        } catch (AppException exception) {
            throw exception;
        } catch (Exception exception) {
            log.warn("Cloudinary private PDF upload failed (exceptionType={}, reason={}).",
                    exception.getClass().getSimpleName(), classifyCloudinaryFailure(exception));
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    // Xóa PDF lớp học trên Cloudinary theo publicId (bắt buộc khớp mẫu folder classroom)
    public void deletePrivateClassPdf(String publicId) {
        if (publicId == null || !publicId.matches(
                "Resource/toeic-learning/classrooms/[A-Za-z0-9-]{1,64}/(materials|submissions/[A-Za-z0-9-]{1,64})/[A-Za-z0-9_-]{1,120}\\.pdf")) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        destroyAsset(publicId, "raw", "private");
    }

    // Dọn PDF âm thầm khi rollback DB hoặc xóa lớp/bài tập mà không ném lỗi ra ngoài
    public void deletePrivateClassPdfQuietly(String publicId) {
        if (publicId == null || publicId.isBlank()) return;
        if (!publicId.matches(
                "Resource/toeic-learning/classrooms/[A-Za-z0-9-]{1,64}/(materials|submissions/[A-Za-z0-9-]{1,64})/[A-Za-z0-9_-]{1,120}\\.pdf")) {
            log.warn("Skipped Cloudinary private PDF cleanup for unexpected publicId pattern.");
            return;
        }
        destroyAsset(publicId, "raw", "private");
    }

    /**
     * Upload ảnh/audio cho đề thi VIP hoặc đề riêng tư dưới dạng {@code type=authenticated}.
     * Trả về kèm một signed URL tạm (hết hạn sau 2 giờ) để frontend xem ngay khi cần.
     */
    public PrivateMediaUpload uploadPrivateExamMedia(MultipartFile file, String folder) {
        requireCloudinaryConfiguration();
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        byte[] bytes = validateUpload(file, folder);
        if (!folder.matches("Resource/toeic-learning/exams/[A-Za-z0-9_-]{1,100}/(audios|images)")) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        String resourceType = folder.endsWith("/audios") ? "video" : "image";
        String requestedPublicId = folder + "/" + UUID.randomUUID();
        try {
            Map<?, ?> result = uploadWithRetry(bytes, ObjectUtils.asMap(
                    "public_id", requestedPublicId,
                    "resource_type", resourceType,
                    "type", "authenticated",
                    "use_filename", false,
                    "unique_filename", false,
                    "overwrite", false
            ));
            String publicId = String.valueOf(result.get("public_id"));
            String format = String.valueOf(result.get("format"));
            String deliveryType = String.valueOf(result.get("type"));
            if (!"authenticated".equals(deliveryType) || !publicId.startsWith(folder + "/") || format.isBlank()) {
                if (!publicId.isBlank()) destroyAsset(publicId, resourceType, "authenticated");
                throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
            }
            PrivateDownload preview = createPrivateExamMediaDownload(publicId, format, resourceType);
            return new PrivateMediaUpload(preview.url(), publicId, format, deliveryType);
        } catch (AppException exception) {
            throw exception;
        } catch (Exception exception) {
            log.warn("Cloudinary private exam media upload failed (folder={}, exceptionType={}, reason={}).",
                    folder, exception.getClass().getSimpleName(), classifyCloudinaryFailure(exception));
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    // Ký URL tạm có thời hạn 2 giờ (7200 giây) cho ảnh/audio đề thi ở chế độ authenticated
    public PrivateDownload createPrivateExamMediaDownload(String publicId, String format, String resourceType) {
        requireCloudinaryConfiguration();
        if (publicId == null || !publicId.matches("Resource/toeic-learning/exams/[A-Za-z0-9/_-]{1,180}")
                || format == null || !format.matches("[A-Za-z0-9]{1,12}")
                || !("image".equals(resourceType) || "video".equals(resourceType))) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        long expiresAt = Instant.now().getEpochSecond() + EXAM_MEDIA_DOWNLOAD_TTL_SECONDS;
        try {
            String url = cloudinary.privateDownload(publicId, format, ObjectUtils.asMap(
                    "resource_type", resourceType, "type", "authenticated", "attachment", false, "expires_at", expiresAt
            ));
            return new PrivateDownload(url, expiresAt);
        } catch (Exception exception) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    // Xóa media đề thi authenticated trên Cloudinary (đồng thời dọn bản local nếu từng rơi vào fallback)
    public void deletePrivateExamMedia(String publicId, String resourceType) {
        if (publicId == null || !publicId.matches("Resource/toeic-learning/exams/[A-Za-z0-9/_-]{1,180}")
                || !("image".equals(resourceType) || "video".equals(resourceType))) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        for (String ext : new String[]{"jpg", "png", "mp3", "wav", "m4a"}) {
            Path candidate = LOCAL_UPLOAD_ROOT.resolve(publicId + "." + ext).normalize();
            if (candidate.startsWith(LOCAL_UPLOAD_ROOT)) {
                try { Files.deleteIfExists(candidate); } catch (IOException ignored) { }
            }
        }
        destroyAsset(publicId, resourceType, "authenticated");
    }

    // Gọi API destroy của Cloudinary kèm invalidate CDN cache
    private void destroyAsset(String publicId, String resourceType, String deliveryType) {
        try { cloudinary.uploader().destroy(publicId, ObjectUtils.asMap(
                "resource_type", resourceType, "type", deliveryType, "invalidate", true));
        } catch (Exception ignored) { log.warn("Cloudinary upload cleanup failed for an application-owned asset."); }
    }

    public record PrivateMediaUpload(String url, String publicId, String format, String deliveryType) { }

    // Tạo link tải PDF private mặc định dạng đính kèm (attachment=true)
    public PrivateDownload createPrivateRawDownload(String publicId, String format) {
        return createPrivateRawDownload(publicId, format, true);
    }

    /**
     * Ký URL tải hoặc xem trước PDF lớp học ({@code raw/private}) với thời hạn 5 phút (300 giây).
     * {@code attachment=false} để trình duyệt mở xem trước inline, {@code true} để tải về máy.
     */
    public PrivateDownload createPrivateRawDownload(String publicId, String format, boolean attachment) {
        requireCloudinaryConfiguration();
        if (publicId == null || publicId.isBlank() || publicId.length() > 512 || !"pdf".equalsIgnoreCase(format)) {
            throw new AppException(ErrorCode.FILE_NOT_FOUND);
        }
        long expiresAt = Instant.now().getEpochSecond() + PRIVATE_DOWNLOAD_TTL_SECONDS;
        try {
            String url = cloudinary.privateDownload(publicId, "pdf", ObjectUtils.asMap(
                    "resource_type", "raw",
                    "type", "private",
                    "attachment", attachment,
                    "expires_at", expiresAt
            ));
            return new PrivateDownload(url, expiresAt);
        } catch (Exception exception) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    /**
     * Đọc và kiểm tra file PDF nộp bài/tài liệu lớp:
     * - Giới hạn dung lượng tối đa 10 MB và đúng mẫu thư mục classroom.
     * - Kiểm tra header magic bytes "%PDF-" và marker kết thúc "%%EOF" trong 2 KB cuối file.
     */
    private byte[] readAndValidateClassPdf(MultipartFile file, String folder) {
        if (file == null || file.isEmpty()) throw new AppException(ErrorCode.FILE_NOT_FOUND);
        if (folder == null || folder.length() > 240
                || !folder.matches("Resource/toeic-learning/classrooms/[A-Za-z0-9-]{1,64}/(materials|submissions/[A-Za-z0-9-]{1,64})")
                || file.getSize() > MAX_CLASS_PDF_BYTES) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        try {
            byte[] bytes = file.getBytes();
            // Magic bytes của PDF: "%PDF-" (0x25 0x50 0x44 0x46 0x2D)
            if (bytes.length < 10 || !startsWith(bytes, 0x25, 0x50, 0x44, 0x46, 0x2D)) {
                throw new AppException(ErrorCode.VALIDATION_ERROR);
            }
            int searchStart = Math.max(0, bytes.length - 2048);
            boolean hasEndMarker = false;
            byte[] endMarker = "%%EOF".getBytes(StandardCharsets.US_ASCII);
            for (int index = searchStart; index <= bytes.length - endMarker.length; index++) {
                boolean matches = true;
                for (int offset = 0; offset < endMarker.length; offset++) {
                    if (bytes[index + offset] != endMarker[offset]) { matches = false; break; }
                }
                if (matches) { hasEndMarker = true; break; }
            }
            if (!hasEndMarker) throw new AppException(ErrorCode.VALIDATION_ERROR);
            return bytes;
        } catch (IOException exception) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    // Làm sạch tên file gốc (loại ký tự đường dẫn, ký tự điều khiển và cắt ngắn tối đa 180 ký tự)
    private String sanitizeFileName(String fileName) {
        if (fileName == null || fileName.isBlank()) return "Tai-lieu.pdf";
        String sanitized = fileName.replace('\\', '_').replace('/', '_').replaceAll("[\\p{Cntrl}]", "_").trim();
        if (sanitized.isBlank()) return "Tai-lieu.pdf";
        return sanitized.length() > 180 ? sanitized.substring(sanitized.length() - 180) : sanitized;
    }

    public record PrivatePdfUpload(String secureUrl, String publicId, long sizeBytes, String originalFileName) { }
    public record PrivateDownload(String url, long expiresAt) { }

    /**
     * Kiểm tra an toàn cho file ảnh (<= 5 MB) và audio (<= 20 MB) trước khi upload:
     * - Bắt buộc folder thuộc APP_FOLDER_PREFIX và không chứa ".." hay "//".
     * - Kiểm tra nội dung thật qua magic bytes/parser thay vì tin đuôi file hay Content-Type.
     */
    private byte[] validateUpload(MultipartFile file, String folder) {
        if (folder == null || folder.length() > 240 || !folder.startsWith(APP_FOLDER_PREFIX)
                || !folder.matches("[A-Za-z0-9/_-]+") || folder.contains("..")
                || folder.contains("//") || folder.endsWith("/")) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }

        boolean audio = folder.endsWith("/audios");
        boolean image = folder.endsWith("/images") || folder.endsWith("/covers")
                || folder.equals(APP_FOLDER_PREFIX + "avatars");
        if (audio == image) throw new AppException(ErrorCode.VALIDATION_ERROR);
        long sizeLimit = audio ? MAX_AUDIO_BYTES : MAX_IMAGE_BYTES;
        if (file.getSize() > sizeLimit) throw new AppException(ErrorCode.VALIDATION_ERROR);

        try {
            byte[] bytes = file.getBytes();
            if (audio) {
                if (!isMp3(bytes) && !isWav(bytes) && !isM4a(bytes)) {
                    throw new AppException(ErrorCode.VALIDATION_ERROR);
                }
            } else if (!isDecodableJpegOrPng(bytes)) {
                throw new AppException(ErrorCode.VALIDATION_ERROR);
            }
            return bytes;
        } catch (IOException exception) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
    }

    // Kiểm tra MP3: nhảy qua ID3v2 tag (nếu có) rồi quét tìm MPEG audio frame sync header hợp lệ
    private boolean isMp3(byte[] bytes) {
        int frameOffset = 0;
        if (startsWith(bytes, 0x49, 0x44, 0x33)) {
            if (bytes.length < 10) return false;
            int tagSize = ((bytes[6] & 0x7F) << 21) | ((bytes[7] & 0x7F) << 14)
                    | ((bytes[8] & 0x7F) << 7) | (bytes[9] & 0x7F);
            frameOffset = 10 + tagSize + ((bytes[5] & 0x10) != 0 ? 10 : 0);
        }
        for (int offset = frameOffset; offset + 4 <= bytes.length && offset < frameOffset + 4096; offset++) {
            int first = bytes[offset] & 0xFF;
            int second = bytes[offset + 1] & 0xFF;
            int third = bytes[offset + 2] & 0xFF;
            int fourth = bytes[offset + 3] & 0xFF;
            int version = (second >> 3) & 0x03;
            int layer = (second >> 1) & 0x03;
            int bitrateIndex = (third >> 4) & 0x0F;
            int sampleIndex = (third >> 2) & 0x03;
            if (first != 0xFF || (second & 0xE0) != 0xE0 || version == 1 || layer == 0
                    || bitrateIndex == 0 || bitrateIndex == 15 || sampleIndex == 3) continue;
            if ((fourth & 0x03) == 2) continue;
            return true;
        }
        return false;
    }

    // Kiểm tra WAV: xác thực header RIFF/WAVE, đối chiếu kích thước và phải có cả chunk "fmt " lẫn "data"
    private boolean isWav(byte[] bytes) {
        if (bytes.length < 44 || !asciiAt(bytes, 0, "RIFF") || !asciiAt(bytes, 8, "WAVE")) return false;
        long declaredSize = (bytes[4] & 0xFFL) | ((bytes[5] & 0xFFL) << 8)
                | ((bytes[6] & 0xFFL) << 16) | ((bytes[7] & 0xFFL) << 24);
        if (declaredSize + 8 > bytes.length || declaredSize < 36) return false;
        boolean hasFormat = false;
        boolean hasAudioData = false;
        int offset = 12;
        while (offset + 8 <= bytes.length && offset + 8 <= declaredSize + 8) {
            String chunk = new String(bytes, offset, 4, java.nio.charset.StandardCharsets.US_ASCII);
            long chunkSize = (bytes[offset + 4] & 0xFFL) | ((bytes[offset + 5] & 0xFFL) << 8)
                    | ((bytes[offset + 6] & 0xFFL) << 16) | ((bytes[offset + 7] & 0xFFL) << 24);
            long chunkEnd = offset + 8L + chunkSize;
            if (chunkEnd > bytes.length || chunkEnd > declaredSize + 8) return false;
            if ("fmt ".equals(chunk) && chunkSize >= 16) hasFormat = true;
            if ("data".equals(chunk) && chunkSize > 0) hasAudioData = true;
            offset = (int) (chunkEnd + (chunkSize & 1));
        }
        return hasFormat && hasAudioData;
    }

    // Kiểm tra M4A: khớp hộp "ftyp" với brand M4A/M4B và có track âm thanh ("hdlr" -> "soun")
    private boolean isM4a(byte[] bytes) {
        if (bytes.length < 12 || !asciiAt(bytes, 4, "ftyp")) return false;
        String brand = new String(bytes, 8, 4, java.nio.charset.StandardCharsets.US_ASCII);
        return (brand.startsWith("M4A") || brand.startsWith("M4B")) && containsAudioHandler(bytes);
    }

    private boolean containsAudioHandler(byte[] bytes) {
        for (int offset = 4; offset <= bytes.length - 8; offset++) {
            if (!asciiAt(bytes, offset, "hdlr")) continue;
            int fullBoxVersionOffset = offset + 4;
            int handlerOffset = fullBoxVersionOffset + 8;
            if (handlerOffset + 4 <= bytes.length && asciiAt(bytes, handlerOffset, "soun")) return true;
        }
        return false;
    }

    /**
     * Kiểm tra ảnh JPEG/PNG thực sự: đối chiếu magic bytes, giải mã thử bằng {@link ImageIO}
     * và chặn ảnh quá khổ (> 8000px mỗi cạnh hoặc > 20 triệu pixel) để chống image bomb tràn RAM.
     */
    private boolean isDecodableJpegOrPng(byte[] bytes) {
        boolean jpeg = startsWith(bytes, 0xFF, 0xD8, 0xFF);
        boolean png = startsWith(bytes, 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A);
        if (!jpeg && !png) return false;
        try (ImageInputStream input = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            if (input == null) return false;
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) return false;
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || width > 8000 || height > 8000
                        || (long) width * height > 20_000_000L) return false;
                var decoded = reader.read(0);
                if (decoded == null) return false;
                decoded.flush();
                return true;
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException exception) {
            return false;
        }
    }

    private boolean startsWith(byte[] bytes, int... signature) {
        if (bytes.length < signature.length) return false;
        for (int index = 0; index < signature.length; index++) {
            if ((bytes[index] & 0xFF) != signature[index]) return false;
        }
        return true;
    }

    private boolean asciiAt(byte[] bytes, int offset, String value) {
        if (bytes.length < offset + value.length()) return false;
        for (int index = 0; index < value.length(); index++) {
            if (bytes[offset + index] != (byte) value.charAt(index)) return false;
        }
        return true;
    }

    /**
     * Dọn tệp media theo URL khi người dùng đổi avatar hoặc admin xóa/thay media đề thi.
     * Hỗ trợ xóa cả file lưu cục bộ (local fallback) lẫn asset trên Cloudinary thuộc đúng cloudName của app.
     */
    public boolean deleteFileByUrl(String fileUrl) {
        if (fileUrl != null && fileUrl.contains("/api/media/local/Resource/toeic-learning/")) {
            int marker = fileUrl.indexOf("/api/media/local/");
            String relativePath = fileUrl.substring(marker + "/api/media/local/".length());
            if (relativePath.matches("Resource/toeic-learning/[A-Za-z0-9/_-]+\\.(jpg|png|mp3|wav|m4a)")
                    && !relativePath.contains("..")) {
                Path target = LOCAL_UPLOAD_ROOT.resolve(relativePath).normalize();
                if (target.startsWith(LOCAL_UPLOAD_ROOT)) {
                    try {
                        return Files.deleteIfExists(target);
                    } catch (IOException ignored) {
                        return false;
                    }
                }
            }
            return false;
        }
        String publicId = extractOwnedPublicId(fileUrl);
        if (publicId == null) return false;
        try {
            String resourceType = URI.create(fileUrl).getPath().split("/")[2];
            Map<?, ?> result = cloudinary.uploader().destroy(publicId,
                    ObjectUtils.asMap("resource_type", resourceType, "invalidate", true));
            return "ok".equals(result.get("result"));
        } catch (Exception exception) {
            log.warn("Cloudinary asset cleanup failed for an application-owned asset.");
            return false;
        }
    }

    /**
     * Trích xuất {@code public_id} từ URL Cloudinary và xác minh nghiêm ngặt:
     * phải là {@code https://res.cloudinary.com/<cloudName>/...} và nằm trong thư mục
     * {@code Resource/toeic-learning/} để tránh bị lợi dụng xóa nhầm asset bên ngoài.
     */
    private String extractOwnedPublicId(String fileUrl) {
        if (fileUrl == null || fileUrl.isBlank()) return null;
        try {
            URI uri = URI.create(fileUrl);
            if (!"https".equalsIgnoreCase(uri.getScheme())
                    || !"res.cloudinary.com".equalsIgnoreCase(uri.getHost())
                    || uri.getUserInfo() != null || uri.getPort() != -1
                    || uri.getQuery() != null || uri.getFragment() != null) return null;

            String[] segments = uri.getPath().split("/");
            if (segments.length < 7 || !cloudName.equals(segments[1])) return null;
            String resourceType = segments[2];
            if (!"image".equals(resourceType) && !"video".equals(resourceType) && !"raw".equals(resourceType)) return null;
            int uploadIndex = -1;
            for (int index = 3; index < segments.length; index++) {
                if ("upload".equals(segments[index])) { uploadIndex = index; break; }
            }
            if (uploadIndex < 0 || uploadIndex + 2 >= segments.length) return null;

            int assetStart = uploadIndex + 1;
            while (assetStart < segments.length && !VERSION_SEGMENT.matcher(segments[assetStart]).matches()) assetStart++;
            if (assetStart + 1 >= segments.length) return null;
            assetStart++;
            String publicId = String.join("/", java.util.Arrays.copyOfRange(segments, assetStart, segments.length));
            if (!publicId.startsWith("Resource/toeic-learning/") || publicId.contains("..")) return null;
            if (!"raw".equals(resourceType)) {
                int extensionSeparator = publicId.lastIndexOf('.');
                if (extensionSeparator > publicId.lastIndexOf('/')) publicId = publicId.substring(0, extensionSeparator);
            }
            return publicId;
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

}
