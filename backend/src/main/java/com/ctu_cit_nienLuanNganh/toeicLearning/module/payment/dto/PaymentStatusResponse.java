package com.ctu_cit_nienLuanNganh.toeicLearning.module.payment.dto;


import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Thông tin trạng thái của một giao dịch PayOS trả về cho trang kết quả thanh toán và lịch sử thanh toán.
 */
@Value
@Builder
public class PaymentStatusResponse {
    /** Mã đơn giao dịch PayOS (payosOrderCode). */
    String transactionReference;
    /** Trạng thái nội bộ: PENDING, SUCCESS, FAILED, CANCELLED hoặc EXPIRED. */
    String status;
    /** Loại sản phẩm thanh toán: TEST_VIP hoặc TEACHER_APPLICATION. */
    String productType;
    /** Tên sản phẩm được lưu snapshot tại thời điểm tạo đơn. */
    String productName;
    /** ID đề thi nếu productType là TEST_VIP; null nếu là TEACHER_APPLICATION. */
    String testId;
    BigDecimal amount;
    LocalDateTime createdAt;
    LocalDateTime paidAt;
}
