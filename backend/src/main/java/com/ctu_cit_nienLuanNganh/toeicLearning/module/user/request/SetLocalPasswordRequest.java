package com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Request body cho POST /api/user/setpassword: yêu cầu Google ID Token vừa xác thực lại (<= 5 phút)
 * kèm mật khẩu mới để tránh trường hợp phiên JWT bị chiếm dụng tự đặt mật khẩu cục bộ.
 */
@Getter
@Setter
public class SetLocalPasswordRequest {
    @NotBlank
    @Size(max = 20_000)
    private String googleIdToken;

    @NotBlank
    @Size(min = 6, max = 100)
    private String newUserPassword;
}
