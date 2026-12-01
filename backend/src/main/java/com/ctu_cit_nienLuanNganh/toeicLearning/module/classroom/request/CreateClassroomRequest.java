package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Payload dùng chung khi giáo viên tạo lớp học mới hoặc chỉnh sửa tên/mô tả lớp hiện có.
 */
@Getter
@Setter
public class CreateClassroomRequest {
    @NotBlank
    @Size(max = 120)
    private String className;

    @Size(max = 2000)
    private String description;
}
