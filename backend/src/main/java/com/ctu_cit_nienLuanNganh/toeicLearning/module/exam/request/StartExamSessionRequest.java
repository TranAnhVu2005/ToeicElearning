package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

/**
 * Payload khởi tạo hoặc tiếp nối một phiên làm bài (POST /api/exam/sessions).
 * Server dùng tập tham số này để tính scopeKey phân biệt Full Test, luyện Part, bài tập lớp hay làm lại câu sai.
 */
@Getter
@Setter
public class StartExamSessionRequest {
    @NotBlank
    @Size(max = 36)
    private String testId;

    @Size(max = 36)
    private String assignmentId; // Có giá trị khi học viên làm bài tập được giao trong lớp

    @Size(max = 36)
    private String sourceResultId; // Có giá trị khi chọn "Luyện lại các câu sai" từ một TestResult cũ

    @Size(max = 7)
    private List<Integer> partNumbers; // Danh sách Part muốn luyện (1–7); rỗng nếu làm Full Test

    @Size(max = 200)
    private List<@NotBlank String> questionIds; // Tập câu sai cụ thể cần luyện lại (phải là tập con câu sai của sourceResultId)

    private boolean restartActive; // false để nối tiếp phiên ACTIVE (khi F5/reload); true để hủy phiên cũ và làm lượt mới
}
