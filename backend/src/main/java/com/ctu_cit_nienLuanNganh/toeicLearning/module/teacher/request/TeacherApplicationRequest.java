package com.ctu_cit_nienLuanNganh.toeicLearning.module.teacher.request;


import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Request body khi người dùng nộp đơn đăng ký trở thành giáo viên (POST /api/teacher-applications).
 */
@Getter
@Setter
public class TeacherApplicationRequest {
    /** Phần tự giới thiệu kinh nghiệm giảng dạy/lý do đăng ký (tối đa 1000 ký tự). */
    @Size(max = 1000)
    private String statement;
}
