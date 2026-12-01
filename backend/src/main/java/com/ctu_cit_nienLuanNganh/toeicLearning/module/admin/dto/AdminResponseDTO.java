package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.BaseCreatedUpdatedDTO;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * Thông tin một tài khoản user trả về cho trang Quản lý người dùng của Admin
 * (dùng cho GET /api/admin/users và PATCH /api/admin/changestatus).
 */
@Getter
@Setter
@SuperBuilder
public class AdminResponseDTO extends BaseCreatedUpdatedDTO {
    private String userName;
    private String userEmail;
    private String userNumberphone;
    private String userAvatar;

    // Ép tên field JSON là "isLocked" để Jackson không tự cắt tiền tố "is" thành "locked"
    @JsonProperty("isLocked")
    private Boolean isLocked;
    private String roleName;
}
