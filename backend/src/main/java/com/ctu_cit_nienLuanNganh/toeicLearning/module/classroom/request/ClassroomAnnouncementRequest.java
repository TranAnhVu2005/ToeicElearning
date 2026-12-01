package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * Payload giáo viên đăng thông báo mới lên Bảng tin lớp học (Stream).
 */
@Data
public class ClassroomAnnouncementRequest {
    // Tiêu đề tùy chọn; nếu để trống backend sẽ tự tạo tiêu đề theo tên lớp
    @Size(max = 200)
    private String title;

    @NotBlank
    @Size(max = 3000)
    private String content;
}
