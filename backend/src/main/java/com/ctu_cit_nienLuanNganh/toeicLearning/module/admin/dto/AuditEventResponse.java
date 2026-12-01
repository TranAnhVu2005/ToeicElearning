package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto;

import java.time.LocalDateTime;

/**
 * Bản ghi nhật ký kiểm toán (audit log) trả về cho Admin tại GET /api/admin/audit-events,
 * ghi lại các hành động quan trọng như đăng nhập, đổi mật khẩu, khóa/mở khóa tài khoản.
 */
public record AuditEventResponse(
        String id,
        LocalDateTime occurredAtUtc,   // Thời điểm xảy ra sự kiện lưu theo UTC trong bảng audit_event
        String actorUserId,            // ID người thực hiện (null nếu đăng nhập thất bại không xác định user)
        String action,                 // Mã hành động (vd: LOGIN_SUCCESS, USER_LOCKED, PASSWORD_CHANGED)
        String targetType,             // Loại đối tượng bị tác động (USER, PAYMENT, ...)
        String targetId,
        String outcome,                // Kết quả thực hiện (SUCCESS / FAILURE)
        String details) {              // Chuỗi mô tả ngắn không chứa dữ liệu nhạy cảm
}
