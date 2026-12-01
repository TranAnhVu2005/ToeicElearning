package com.ctu_cit_nienLuanNganh.toeicLearning.module.media.service;


import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.service.CloudinaryService;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.ExamMediaAsset;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.ExamMediaAssetRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Objects;

/**
 * Quản lý sổ đăng ký các file media riêng tư của đề thi (audio/ảnh có deliveryType = "authenticated").
 * Được MediaController gọi khi upload và ExamServiceImpl gọi để kiểm tra quyền gắn media vào câu hỏi/đề thi.
 */
@Service
@RequiredArgsConstructor
public class ExamMediaAssetService {
    private final ExamMediaAssetRepository assetRepository;

    /**
     * Lưu thông tin media riêng tư vừa tải lên Cloudinary.
     * Chỉ chấp nhận deliveryType là "authenticated", resourceType là "image" hoặc "video" và chưa trùng publicId.
     */
    @Transactional
    public void registerUpload(User uploader, CloudinaryService.PrivateMediaUpload uploaded, String resourceType) {
        if (uploader == null || uploaded == null || !"authenticated".equals(uploaded.deliveryType())
                || !("image".equals(resourceType) || "video".equals(resourceType))) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
        if (assetRepository.findByPublicId(uploaded.publicId()).isPresent()) {
            throw new AppException(ErrorCode.FILE_UPLOAD_FAILED);
        }
        assetRepository.save(ExamMediaAsset.builder()
                .publicId(uploaded.publicId())
                .format(uploaded.format())
                .resourceType(resourceType)
                .deliveryType(uploaded.deliveryType())
                .uploadedBy(uploader)
                .build());
    }

    /**
     * Xác minh người tạo/sửa đề có quyền dùng publicId này không (chỉ ADMIN hoặc chính người đã upload),
     * đồng thời đối chiếu khớp format, resourceType và deliveryType để tránh giả mạo metadata media.
     */
    @Transactional
    public boolean canUse(User actor, String publicId, String format, String deliveryType, String resourceType) {
        if (actor == null || publicId == null) return false;
        return assetRepository.findByPublicId(publicId)
                .filter(asset -> asset.getUploadedBy() != null
                        && (isAdmin(actor) || actor.getId().equals(asset.getUploadedBy().getId()))
                        && Objects.equals(format, asset.getFormat())
                        && Objects.equals(resourceType, asset.getResourceType())
                        && Objects.equals(deliveryType, asset.getDeliveryType()))
                .isPresent();
    }

    /**
     * Kiểm tra publicId có thuộc nhóm tài nguyên riêng tư (authenticated) hay không,
     * dùng để MediaController chặn truy cập qua route công khai /api/media/local/**.
     */
    @Transactional
    public boolean isRegisteredPrivateAsset(String publicId) {
        return publicId != null && assetRepository.findByPublicId(publicId)
                .filter(asset -> "authenticated".equals(asset.getDeliveryType()))
                .isPresent();
    }

    /** Xóa bản ghi vết media khỏi DB sau khi xóa đề hoặc dọn file trên Cloudinary. */
    @Transactional
    public void forget(String publicId) {
        if (publicId != null && !publicId.isBlank()) assetRepository.deleteByPublicId(publicId);
    }

    private boolean isAdmin(User actor) {
        return actor.getRole() != null && "ROLE_ADMIN".equals(actor.getRole().getRoleName());
    }
}
