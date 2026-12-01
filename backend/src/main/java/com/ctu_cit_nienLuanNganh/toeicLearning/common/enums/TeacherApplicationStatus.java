package com.ctu_cit_nienLuanNganh.toeicLearning.common.enums;

/**
 * Trạng thái vòng đời của hồ sơ đăng ký mở quyền Giáo viên.
 * Luồng chuẩn: {@code PENDING_PAYMENT -> PENDING_REVIEW -> APPROVED / REJECTED}.
 */
public enum TeacherApplicationStatus {
    // Đã tạo đơn đăng ký, đang chờ hoàn tất thanh toán phí mở khóa qua PayOS
    PENDING_PAYMENT,
    // Đã thanh toán thành công, chờ Admin duyệt hồ sơ
    PENDING_REVIEW,
    // Đã được Admin phê duyệt và bật quyền giáo viên cho tài khoản
    APPROVED,
    // Bị Admin từ chối (kèm lý do)
    REJECTED
}
