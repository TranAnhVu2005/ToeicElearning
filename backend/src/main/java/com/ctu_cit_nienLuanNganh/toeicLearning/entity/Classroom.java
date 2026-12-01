package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `classroom` trong MySQL — lưu thông tin lớp học trực tuyến do giáo viên tạo và quản lý.
 * Quan hệ khóa ngoại: `teacher_id` trỏ tới bảng `user` (giáo viên chủ sở hữu lớp).
 * Ràng buộc unique trên cột `class_code` để mã tham gia lớp không trùng giữa các lớp.
 */
@Entity
@Table(name = "classroom")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Classroom extends BaseCreatedUpdatedEntity {
    // Tên lớp học
    @Column(name = "class_name", nullable = false)
    private String className;

    // Mô tả ngắn về lớp học (có thể để trống)
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    // Mã tham gia lớp duy nhất (học viên nhập để xin vào lớp, giáo viên có thể xoay vòng tạo mã mới)
    @Column(name = "class_code", nullable = false, unique = true)
    private String classCode;

    // Mã màu chủ đề giao diện lớp học do giáo viên tùy chỉnh trong hộp thoại Tuỳ chỉnh giao diện
    @Column(name = "theme_color", length = 32)
    private String themeColor;

    // URL ảnh bìa lớp học (ảnh mẫu hoặc ảnh giáo viên tải lên Cloudinary/local)
    @Column(name = "banner_url", length = 1000)
    private String bannerUrl;

    // Giáo viên sở hữu và quản trị lớp học
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teacher_id", nullable = false)
    private User teacher;
}
