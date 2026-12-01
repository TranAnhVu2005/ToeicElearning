package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import lombok.Builder;
import lombok.Value;

/**
 * Thống kê tổng hợp tình hình nộp bài của một bài tập cho giáo viên xem ở tab Điểm số.
 */
@Value
@Builder
public class AssignmentSummaryResponse {
    // Tổng số học viên đã được duyệt (APPROVED) trong lớp
    int eligibleStudents;
    // Số học viên đã có ít nhất một lần nộp bài
    int submittedCount;
    // Số học viên có bài nộp bị đánh dấu nộp trễ
    int lateCount;
    // Số học viên chưa nộp sau khi đã qua hạn chót
    int missingCount;
    // Số học viên chưa nộp khi vẫn còn hạn
    int notSubmittedCount;
    // Số bài đã được giáo viên chấm điểm hoặc gửi nhận xét (trạng thái GRADED)
    int reviewedCount;
    // Điểm trung bình tính trên các bài đã được chấm/nhận xét và có điểm (null nếu chưa có bài nào)
    Double averageScore;
    // Mẫu số dùng để tính averageScore
    int averageScoreSubmissionCount;
}
