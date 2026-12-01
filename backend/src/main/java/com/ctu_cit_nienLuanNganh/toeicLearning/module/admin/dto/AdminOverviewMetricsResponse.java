package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto;

import lombok.Builder;
import lombok.Value;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * DTO tổng hợp các thẻ số liệu trên đầu trang Admin Dashboard (GET /api/admin/metrics/overview),
 * được tính theo múi giờ báo cáo APP_REPORTING_TIME_ZONE trong AdminMetricsService.
 */
@Value
@Builder
public class AdminOverviewMetricsResponse {
    long activeUsers;                   // Số user có heartbeat trong cửa sổ online (activeWindowMinutes)
    int activeWindowMinutes;            // Độ rộng cửa sổ tính đang online (5 phút)
    long submittedAttemptsToday;        // Số bài thi đã nộp hôm nay
    long startedAttemptsToday;          // Số phiên làm bài được mở hôm nay
    long uniqueLoginsToday;             // Số user riêng biệt đăng nhập hôm nay
    long loginCountToday;               // Tổng lượt đăng nhập thành công hôm nay
    long uniqueLoginsThisMonth;         // Số user riêng biệt đăng nhập từ đầu tháng tới hiện tại
    long startedAttemptsThisMonth;      // Số phiên làm bài được mở trong tháng hiện tại
    long submittedAttemptsThisMonth;    // Số bài thi đã nộp trong tháng hiện tại
    LocalDate reportingDate;            // Ngày báo cáo hiện tại theo múi giờ thống kê
    String timeZone;                    // Mã múi giờ đang dùng để gom nhóm (mặc định Asia/Ho_Chi_Minh)
    LocalDateTime generatedAt;          // Thời điểm sinh số liệu thống kê
}
