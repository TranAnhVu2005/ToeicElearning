package com.ctu_cit_nienLuanNganh.toeicLearning.module.teacher.request;


import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Request body khi Admin duyệt hoặc từ chối hồ sơ giáo viên (bên AdminController).
 */
@Getter
@Setter
public class TeacherApplicationReviewRequest {
    /** Lý do xét duyệt; bắt buộc phải nhập khi Admin từ chối hồ sơ (tối đa 500 ký tự). */
    @Size(max = 500)
    private String reason;
}
