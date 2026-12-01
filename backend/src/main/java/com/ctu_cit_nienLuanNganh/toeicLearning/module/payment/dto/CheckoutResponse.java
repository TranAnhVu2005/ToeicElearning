package com.ctu_cit_nienLuanNganh.toeicLearning.module.payment.dto;


import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Kết quả trả về sau khi tạo link thanh toán PayOS (dùng chung cho cả mua đề VIP và nộp phí đăng ký giáo viên).
 */
@Value
@Builder
public class CheckoutResponse {
    /** ID hồ sơ giáo viên nếu đây là giao dịch đăng ký giáo viên; null nếu là mua đề VIP. */
    String applicationId;
    /** Mã đơn giao dịch PayOS (payosOrderCode) dùng để đối chiếu và tra cứu trạng thái. */
    String transactionReference;
    /** Đường dẫn trang thanh toán/QR PayOS để frontend chuyển hướng người dùng tới. */
    String checkoutUrl;
    String paymentStatus;
    BigDecimal amount;
    /** Thời điểm hết hạn của link thanh toán (mặc định 15 phút kể từ lúc tạo). */
    LocalDateTime expiresAt;
}
