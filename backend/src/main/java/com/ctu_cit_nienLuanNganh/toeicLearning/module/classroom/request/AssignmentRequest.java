package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request;

import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.LatePolicy;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Payload tạo mới hoặc cập nhật bài tập trong lớp học.
 * Service yêu cầu phải có ít nhất một trong hai: testId (giao đề thi) hoặc materialId (giao tệp PDF).
 */
@Getter
@Setter
public class AssignmentRequest {
    @NotBlank
    @Size(max = 255)
    private String title;

    @Size(max = 5000)
    private String instructions;

    // ID đề thi TOEIC muốn giao (null nếu giao bài tập dạng PDF)
    @Size(max = 64)
    private String testId;

    // ID tài liệu PDF đính kèm (có thể là tài liệu có flag assignmentAttachment=true)
    @Size(max = 64)
    private String materialId;

    // Hạn nộp bài theo giờ nghiệp vụ hệ thống (bắt buộc là thời điểm tương lai)
    @NotNull
    @Future
    private LocalDateTime deadline;

    @NotNull
    private LatePolicy latePolicy;
}
