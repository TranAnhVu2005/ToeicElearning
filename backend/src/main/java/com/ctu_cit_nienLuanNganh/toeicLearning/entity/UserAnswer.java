package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseEntity;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `user_answer` trong MySQL — lưu đáp án thí sinh đã chọn cho từng câu hỏi trong một lượt làm bài.
 * Kế thừa BaseEntity vì bảng này không có `created_at`/`updated_at`.
 * Quan hệ khóa ngoại: `test_result_id` -> `test_result` và `question_id` -> `question`
 * (vì vậy khi sửa đề thi phải cập nhật tại chỗ Question để giữ nguyên lịch sử xem lại bài).
 */
@Entity
@Table(name = "user_answer")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class UserAnswer extends BaseEntity { // Bảng này trong SQL không có created_at/updated_at nên kế thừa trực tiếp BaseEntity
    // Phương án người dùng đã chọn ('A', 'B', 'C', 'D' hoặc null nếu bỏ trống)
    @Column(name = "selected_answer", length = 1)
    private Character selectedAnswer;

    // Kết quả đúng/sai của câu trả lời này tại thời điểm chấm bài
    @Column(name = "is_correct", nullable = false)
    private Boolean isCorrect;

    // Lượt kết quả bài thi chứa câu trả lời này
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_result_id")
    private TestResult testResult;

    // Câu hỏi tương ứng trong đề thi
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "question_id")
    private Question question;
}
