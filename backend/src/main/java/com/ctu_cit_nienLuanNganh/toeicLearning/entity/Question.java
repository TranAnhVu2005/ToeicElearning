package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonView;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiViews;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `question` trong MySQL — lưu từng câu hỏi trắc nghiệm A/B/C/D trong một cụm `ContextQuestion`.
 * Quan hệ khóa ngoại: `context_question_id` trỏ tới `context_question` (`@JsonIgnore` để cắt vòng lặp serialize).
 * Phân tách `@JsonView`: thí sinh làm bài (`ExamDetail`) chỉ nhận đề và lựa chọn A–D; còn `correctAnswer` và `explanation`
 * gắn `ApiViews.Admin` để không lộ đáp án trước khi nộp bài.
 */
@Entity
@Table(name = "question")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Question extends BaseCreatedUpdatedEntity {
    // Nội dung câu hỏi (Part 6 có thể để trống với các câu điền vào chỗ trống trong đoạn văn)
    @Column(name = "question_content", columnDefinition = "TEXT")
    @JsonView(ApiViews.ExamDetail.class)
    private String questionContent;

    // Phương án A
    @Column(name = "option_a", length = 500)
    @JsonView(ApiViews.ExamDetail.class)
    private String optionA;

    // Phương án B
    @Column(name = "option_b", length = 500)
    @JsonView(ApiViews.ExamDetail.class)
    private String optionB;

    // Phương án C
    @Column(name = "option_c", length = 500)
    @JsonView(ApiViews.ExamDetail.class)
    private String optionC;

    // Phương án D (Part 2 chỉ có 3 phương án A/B/C nên optionD có thể trống)
    @Column(name = "option_d", length = 500)
    @JsonView(ApiViews.ExamDetail.class)
    private String optionD;

    // Đáp án đúng ('A', 'B', 'C' hoặc 'D'), ẩn khỏi payload ExamDetail của người đang làm bài
    @JsonView(ApiViews.Admin.class)
    @Column(name = "correct_answer", nullable = false, length = 1)
    private char correctAnswer;

    // Giải thích đáp án chi tiết (hiển thị khi xem lại bài thi hoặc ở trang quản trị/AI Nuna)
    @JsonView(ApiViews.Admin.class)
    @Column(name = "explanation", columnDefinition = "TEXT")
    private String explanation;

    // Số thứ tự toàn bài của câu hỏi (1..200 đối với Full Test), dùng để sắp xếp và hiển thị đúng số câu
    @Column(name = "question_number")
    @Builder.Default
    @JsonView(ApiViews.ExamDetail.class)
    private Integer questionNumber = 0;

    // Cụm ngữ cảnh chứa câu hỏi này
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "context_question_id")
    @JsonIgnore
    private ContextQuestion contextQuestion;
}
