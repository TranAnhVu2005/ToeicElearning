package com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.dto;

import lombok.Builder;
import lombok.Data;

/**
 * Dữ liệu trả về cho client sau khi đăng ký hoặc đăng nhập thành công (LOCAL hoặc Google),
 * gồm thông tin cơ bản của user, role và JWT Bearer accessToken để frontend lưu phiên làm việc.
 */
@Data
@Builder
public class AuthResponseDTO {
    private String id;
    private String userName;
    private String userEmail;
    private String userNumberphone;
    private String userAvatar;
    private String role;
    private String accessToken; // JWT Bearer token mang userId, role và authVersion
}
