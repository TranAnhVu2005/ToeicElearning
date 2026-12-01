package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;

/**
 * Metadata và cờ quyền truy cập của một đề thi, trả về từ GET /api/exam/{testID}/access.
 * Giúp trang chi tiết khóa học (CourseDetailPage) biết nên mở phòng thi hay hiển thị nút mua đề VIP qua PayOS.
 */
@Value
@Builder
public class TestAccessResponse {
    String testId;
    String title;
    String status;       // DRAFT hoặc PUBLISHED
    boolean vip;         // true nếu là đề thương mại trả phí
    BigDecimal priceVnd; // Giá bán theo VND cấu hình trên đề
    boolean hasAccess;   // true nếu đề miễn phí, thuộc lớp đã duyệt hoặc user đã có TestEntitlement
}
