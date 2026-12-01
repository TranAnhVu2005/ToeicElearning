package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Chi tiết một bài làm đã nộp dùng cho màn hình xem lại đáp án (TestResultPage) và giáo viên xem bài nộp lớp.
 * Chứa đầy đủ đáp án đúng, giải thích, transcript và nhận xét giáo viên (chỉ trả sau khi bài đã submit).
 */
@Getter
@Setter
@Builder
public class TestResultDetailResponseDTO {
    private String testResultId;
    private String testId;
    private String testTitle;
    private String partId;
    private String partName;

    private Integer listeningScore;
    private Integer readingScore;
    private Integer totalScore;
    private String scoreType;
    private Integer correctCount;
    private Integer totalCount;
    private Integer totalTime;
    private LocalDateTime createdAt;
    private String teacherComment; // Nhận xét của giáo viên nếu kết quả gắn với bài tập lớp
    private String assignmentId;
    private String sourceResultId; // ID bài thi gốc nếu lượt này làm lại các câu sai
    private Boolean lateSubmission; // Cờ nộp trễ tính theo deadline snapshot của bài tập

    private List<QuestionReviewDTO> questions;

    /** Thông tin chi tiết từng câu hỏi đã làm để đối chiếu đáp án và đọc giải thích. */
    @Getter
    @Setter
    @Builder
    public static class QuestionReviewDTO {
        private String questionId;
        private Integer questionNumber;
        private Integer partNumber;
        private String partName;

        // Ngữ cảnh (audio/ảnh đã ký link tạm thời nếu là private media)
        private String contextQuestionId;
        private String audioUrl;
        private String imageUrl;
        private String paragraph;
        private String transcript;
        private String translation;

        // Nội dung câu hỏi & 4 lựa chọn
        private String questionContent;
        private String optionA;
        private String optionB;
        private String optionC;
        private String optionD;

        // Kết quả đối chiếu
        private Character correctAnswer;  // Đáp án đúng lưu trong DB
        private Character selectedAnswer; // Đáp án thí sinh đã chọn (null nếu bỏ trống)
        private Boolean isCorrect;
        private String explanation;       // Lời giải thích chi tiết của câu hỏi
    }
}
