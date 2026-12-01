package com.ctu_cit_nienLuanNganh.toeicLearning.common.dto;

import java.time.LocalDateTime;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * DTO nền mở rộng từ {@link BaseCreatedDTO}, bổ sung thêm thời điểm cập nhật gần nhất.
 */
@Getter
@Setter
@SuperBuilder

public abstract class BaseCreatedUpdatedDTO extends BaseCreatedDTO {
    // Thời điểm bản ghi được chỉnh sửa lần cuối
    private LocalDateTime updatedAt;
}
