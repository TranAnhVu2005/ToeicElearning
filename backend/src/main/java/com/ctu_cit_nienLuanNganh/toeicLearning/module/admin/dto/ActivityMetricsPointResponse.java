package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto;

import lombok.Builder;
import lombok.Value;

/**
 * Một điểm dữ liệu trên biểu đồ hoạt động Admin (theo ngày hoặc theo tháng),
 * do AdminMetricsService trả về cho endpoint /api/admin/metrics/activity và /activity/monthly.
 */
@Value
@Builder
public class ActivityMetricsPointResponse {
    String period;             // Mốc thời gian dạng yyyy-MM-dd (theo ngày) hoặc yyyy-MM (theo tháng)
    long uniqueLoginUsers;     // Số user khác nhau đăng nhập thành công trong kỳ
    long loginCount;           // Tổng số lượt đăng nhập thành công trong kỳ
    long startedAttempts;      // Số phiên làm bài thi được bắt đầu
    long submittedAttempts;    // Số bài thi đã nộp hoàn tất
}
