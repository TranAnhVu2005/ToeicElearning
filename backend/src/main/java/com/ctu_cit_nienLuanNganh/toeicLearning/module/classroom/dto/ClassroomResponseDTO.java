package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.BaseCreatedUpdatedDTO;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * DTO khung kế thừa thời gian tạo/cập nhật cho lớp học (giữ tương thích nếu module khác tham chiếu).
 */
@Getter
@Setter
@SuperBuilder
public class ClassroomResponseDTO extends BaseCreatedUpdatedDTO {
}
