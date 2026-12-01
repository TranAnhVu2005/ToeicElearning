package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `exam_media_asset` trong MySQL — đăng ký metadata các file ảnh/audio đề thi đã tải lên Cloudinary.
 * Quan hệ khóa ngoại: `uploaded_by_id` trỏ tới `user` (người tải lên).
 * Ràng buộc unique `uk_exam_media_asset_public_id` trên `public_id` để chống đăng ký trùng; chỉ media đã đăng ký
 * và đúng chủ sở hữu (hoặc Admin) mới được phép gắn vào đề thi nhằm tránh gắn chéo media trái phép.
 */
@Entity
@Table(name = "exam_media_asset", uniqueConstraints = {
        @UniqueConstraint(name = "uk_exam_media_asset_public_id", columnNames = "public_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class ExamMediaAsset extends BaseCreatedEntity {
    // Public ID duy nhất của file trên Cloudinary
    @Column(name = "public_id", nullable = false, length = 512)
    private String publicId;

    // Định dạng file (mp3, png, jpg...)
    @Column(name = "media_format", nullable = false, length = 16)
    private String format;

    // Loại tài nguyên trên Cloudinary (image hoặc video cho audio mp3)
    @Column(name = "resource_type", nullable = false, length = 16)
    private String resourceType;

    // Kiểu phân phối trên Cloudinary (authenticated/private cho media đề thi bảo mật)
    @Column(name = "delivery_type", nullable = false, length = 16)
    private String deliveryType;

    // Tài khoản giáo viên hoặc Admin đã tải tệp này lên
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "uploaded_by_id", nullable = false)
    private User uploadedBy;
}
