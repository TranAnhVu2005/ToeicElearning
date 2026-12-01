package com.ctu_cit_nienLuanNganh.toeicLearning.common.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * DTO gốc cho các response trả về đối tượng có định danh UUID.
 */
@Getter
@Setter
@SuperBuilder
public abstract class BaseDTO {
    // Khóa chính dạng chuỗi UUID của bản ghi
    private String id;
}
