package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Thông tin một giao dịch thanh toán PayOS trả về cho màn hình Quản lý giao dịch của Admin
 * (GET /api/admin/payments và /api/admin/payments/{paymentId}).
 */
@Getter
@Builder
public class PaymentTransactionResponseDTO {
    private String id;
    private String payerId;                    // ID user thực hiện thanh toán
    private String payerName;                  // Tên hiển thị của người mua
    private String payerEmail;                 // Email người mua
    private String productType;                // Loại sản phẩm: TEST_VIP hoặc TEACHER_APPLICATION
    private String productName;                // Tên gói/đề snapshot tại thời điểm tạo đơn
    private BigDecimal amount;                 // Số tiền giao dịch
    private String currency;                   // Đơn vị tiền tệ (VND)
    private String transactionReference;       // Mã đơn hàng PayOS (payos_order_code)
    private String providerTransactionNumber;  // Mã tham chiếu giao dịch phía PayOS (payos_reference)
    private String providerResponseCode;       // Mã phản hồi từ PayOS (payos_code)
    private String providerTransactionStatus;  // Trạng thái thô từ PayOS (payos_status)
    private String status;                     // Trạng thái nội bộ: PENDING, SUCCESS, FAILED, CANCELLED, EXPIRED
    private LocalDateTime paymentDate;         // Thời điểm khởi tạo giao dịch
    private LocalDateTime paidAt;              // Thời điểm xác nhận thanh toán thành công
}
