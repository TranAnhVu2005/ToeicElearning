package com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Request body cho API POST /api/user/changepassword của tài khoản đã có mật khẩu cục bộ.
 */
@Getter
@Setter
public class UserChangePasswordRequest {
    @NotBlank(message = "Mật khẩu cũ không được để trống")
    private String oldUserPassword;

    @NotBlank(message = "Mật khẩu mới không được để trống")
    @Size(min = 6, max = 100, message = "Mật khẩu mới phải từ 6 đến 100 ký tự")
    private String newUserPassword;
}
