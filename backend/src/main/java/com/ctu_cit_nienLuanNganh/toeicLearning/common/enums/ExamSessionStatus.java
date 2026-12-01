package com.ctu_cit_nienLuanNganh.toeicLearning.common.enums;

/**
 * Các trạng thái vòng đời của một phiên làm bài thi ({@code ExamSession}),
 * giúp phân biệt bài đang làm dở để khôi phục (resume) với bài đã kết thúc.
 */
public enum ExamSessionStatus {
    // Đang làm bài dở, cho phép đồng bộ đáp án và tiếp tục (resume)
    ACTIVE,
    // Đã nộp bài và chấm điểm xong (chỉ có 1 session ACTIVE chuyển sang SUBMITTED)
    SUBMITTED,
    // Người dùng chủ động hủy phiên làm bài dở
    CANCELLED,
    // Hết thời gian làm bài theo hạn server trước khi nộp thủ công
    EXPIRED
}
