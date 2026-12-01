package com.ctu_cit_nienLuanNganh.toeicLearning.module.teacher.dto;


import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TeacherApplicationStatus;
import lombok.Builder;
import lombok.Value;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Dữ liệu chi tiết hồ sơ đăng ký giáo viên trả về cho ứng viên (/me) và trang Admin duyệt giáo viên.
 * Tách rõ status của hồ sơ xét duyệt với paymentStatus của giao dịch PayOS đi kèm.
 */
@Value
@Builder
public class TeacherApplicationResponse {
    String id;
    String userId;
    String userName;
    String userEmail;
    /** Nội dung giới thiệu/lý do đăng ký của ứng viên. */
    String statement;
    /** Trạng thái hồ sơ: PENDING_PAYMENT, PENDING_REVIEW, APPROVED hoặc REJECTED. */
    TeacherApplicationStatus status;
    /** Trạng thái giao dịch PayOS gắn với hồ sơ (PENDING, SUCCESS, EXPIRED, CANCELLED...). */
    String paymentStatus;
    /** Mã đơn payosOrderCode của giao dịch gần nhất gắn với hồ sơ. */
    String transactionReference;
    BigDecimal amount;
    LocalDateTime createdAt;
    LocalDateTime reviewedAt;
    String reviewerName;
    /** Lý do từ chối do Admin nhập khi status = REJECTED. */
    String reviewReason;
}
