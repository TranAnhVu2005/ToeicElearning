package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Payload giáo viên gửi lên khi chấm điểm/nhận xét bài nộp của học viên.
 */
@Getter
@Setter
public class AssignmentFeedbackRequest {
    // Điểm thang TOEIC 0–990 (tùy chọn; chỉ dùng khi chấm bài nộp PDF vì bài thi Đề TOEIC tự chấm ở server)
    @Min(0)
    @Max(990)
    private Integer score;

    // Nội dung nhận xét bắt buộc gửi cho học viên
    @NotBlank
    @Size(max = 5000)
    private String comment;
}
