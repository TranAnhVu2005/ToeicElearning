package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request;

import lombok.Getter;
import lombok.Setter;

/**
 * Dữ liệu đầu vào cho một câu hỏi đơn lẻ nằm trong ContextQuestionRequest.
 * Khi xuất bản đề, Part 6 cho phép để trống questionContent (câu điền chỗ trống), Part 2 chỉ dùng đáp án A/B/C.
 */
@Getter
@Setter
public class QuestionRequest {
    private String questionContent;
    private String optionA;
    private String optionB;
    private String optionC;
    private String optionD;
    private String correctAnswer;  // Ký tự đáp án đúng A, B, C hoặc D
    private String explanation;    // Giải thích chi tiết hiển thị ở màn hình review và trợ lý AI
    private Integer questionNumber; // Số câu toàn bài (1–200)
}
