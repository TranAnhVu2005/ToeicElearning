package com.ctu_cit_nienLuanNganh.toeicLearning.common.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;

/**
 * DTO nền bổ sung thêm thời điểm tạo bản ghi cho các response kế thừa từ {@link BaseDTO}.
 */
@Getter
@Setter
@SuperBuilder
public abstract class  BaseCreatedDTO extends BaseDTO{
    // Thời điểm tạo bản ghi
    private LocalDateTime createdAt;
}
