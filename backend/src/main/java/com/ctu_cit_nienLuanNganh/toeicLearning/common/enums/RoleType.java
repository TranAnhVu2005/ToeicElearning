package com.ctu_cit_nienLuanNganh.toeicLearning.common.enums;

/**
 * Vai trò hệ thống lưu trong bảng {@code roles} và dùng cho Spring Security ({@code hasRole}).
 * Lưu ý: quyền giáo viên không tách thành role mới mà kiểm soát qua cờ {@code User.isTeacher}
 * và hồ sơ {@code TeacherApplication}.
 */
public enum RoleType {
    // Người dùng thông thường (học viên, hoặc giáo viên nếu được duyệt thêm cờ isTeacher)
    ROLE_USER,
    // Quản trị viên toàn hệ thống
    ROLE_ADMIN
}
