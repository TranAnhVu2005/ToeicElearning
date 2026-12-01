package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto;

import lombok.Builder;
import lombok.Value;

import java.time.LocalDate;

/**
 * Số liệu lượt bắt đầu và lượt nộp bài thi của một ngày cụ thể
 * cho biểu đồ tại GET /api/admin/metrics/tests.
 */
@Value
@Builder
public class DailyTestMetricsResponse {
    LocalDate date;
    long submittedAttempts;
    long startedAttempts;
}
