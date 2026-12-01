package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

/**
 * Request nộp bài thi gửi lên POST /api/exam/submit.
 * Server chỉ dùng submissionKey (chống nộp trùng), sessionId và danh sách đáp án (nếu chưa hết giờ);
 * thời gian làm bài thực tế được tính lại từ ExamSession trên server.
 */
@Getter
@Setter
public class SubmitExamAnswer {
    @NotBlank(message = "Khóa gửi bài không được để trống")
    @Pattern(regexp = "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}")
    private String submissionKey; // UUID sinh ở client cho mỗi lượt làm bài để đảm bảo idempotency khi retry

    @NotBlank(message = "ID bài thi không được để trống")
    private String testId;

    @NotBlank(message = "ID phiên làm bài không được để trống")
    @Size(max = 36)
    private String sessionId;

    @Size(max = 36)
    private String assignmentId; // Có giá trị nếu nộp cho bài tập lớp học

    @Size(max = 36)
    private String sourceResultId; // Có giá trị nếu đang làm lại các câu sai từ kết quả cũ

    @Size(max = 200)
    private List<@NotBlank String> questionIds; // Tập câu hỏi mục tiêu khi luyện lại câu sai

    // Nếu làm fulltest thì partId là null, còn nếu luyện 1 Part thì điền partId
    private String partId;

    @NotNull(message = "Thời gian làm bài không được để trống")
    @Min(0)
    @Max(7200)
    private Integer totalTime;
    @Size(max = 7)
    private List<String> partIds;
    @Size(max = 7)
    private List<Integer> partNumbers;
    @Valid
    @Size(max = 200)
    private List<SingleAnswerRequest> answers;

    /** Cặp questionId và lựa chọn A/B/C/D của thí sinh cho một câu hỏi. */
    @Getter
    @Setter
    public static class SingleAnswerRequest{
        @NotBlank
        private String questionId;
        private Character selectedAnswer;
    }
}
