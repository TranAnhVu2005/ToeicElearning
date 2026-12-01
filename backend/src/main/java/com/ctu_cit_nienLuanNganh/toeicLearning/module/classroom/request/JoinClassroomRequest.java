package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

/**
 * Payload học viên nhập mã lớp 8 ký tự để gửi yêu cầu xin tham gia lớp học.
 */
@Getter
@Setter
public class JoinClassroomRequest {
    @NotBlank
    @Pattern(regexp = "[A-Za-z0-9]{8}")
    private String classCode;
}
