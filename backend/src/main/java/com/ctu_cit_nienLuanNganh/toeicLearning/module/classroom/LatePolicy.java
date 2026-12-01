package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom;

/**
 * Chính sách xử lý nộp bài sau hạn (deadline) của bài tập trong lớp học.
 */
public enum LatePolicy {
    // Chặn không cho nộp bài (hoặc không gắn kết quả thi vào bài tập) sau khi quá hạn
    REJECT_AFTER_DEADLINE,
    // Vẫn cho phép nộp sau hạn nhưng gắn cờ nộp trễ (late = true)
    ACCEPT_AND_MARK_LATE
}
