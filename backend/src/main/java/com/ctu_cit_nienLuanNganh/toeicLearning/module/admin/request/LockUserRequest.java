package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

/**
 * Payload đầu vào cho API PATCH /api/admin/changestatus để khóa hoặc mở khóa một tài khoản user.
 */
@Getter
@Setter
public class LockUserRequest {
    @NotBlank(message = "ID người dùng không được để trống")
    private String userId;

    // Dùng @NotNull (thay vì @NotBlank) vì kiểu dữ liệu là Boolean; @JsonProperty giữ nguyên key "isLocked"
    @NotNull(message = "Trạng thái khóa không được để trống")
    @JsonProperty("isLocked")
    private Boolean isLocked;
}
