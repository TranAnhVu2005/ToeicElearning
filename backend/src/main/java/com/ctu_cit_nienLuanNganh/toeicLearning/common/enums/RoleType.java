package com.ctu_cit_nienLuanNganh.toeicLearning.common.enums;

/**
 * Các hằng vai trò cơ bản đối chiếu với bảng {@code role} và dùng cho Spring Security ({@code hasRole}).
 * Lưu ý: trong CSDL, bảng {@code role} gồm 3 vai trò {@code ROLE_USER}, {@code ROLE_TEACHER} và {@code ROLE_ADMIN};
 * vai trò {@code ROLE_TEACHER} được cấp trực tiếp qua {@code user.role_id} khi Admin duyệt hồ sơ {@code TeacherApplication}.
 */
public enum RoleType {
    // Người dùng thông thường (học viên)
    ROLE_USER,
    // Quản trị viên toàn hệ thống
    ROLE_ADMIN
}
