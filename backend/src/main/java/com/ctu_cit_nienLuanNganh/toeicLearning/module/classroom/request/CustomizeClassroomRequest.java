package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Payload tùy chỉnh giao diện lớp học (màu chủ đề và ảnh bìa kiểu Google Classroom).
 */
@Getter
@Setter
public class CustomizeClassroomRequest {
    // Mã màu preset (ví dụ: blue, green, pink...); ClassroomService sẽ kiểm tra lại trong allowlist
    @Size(max = 32)
    private String themeColor;

    // Đường dẫn ảnh bìa: chấp nhận dạng preset:*, URL Cloudinary hoặc /api/media/local/...
    @Size(max = 1000)
    private String bannerUrl;
}
