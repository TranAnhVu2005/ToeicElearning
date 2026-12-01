package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

/**
 * Payload giáo viên dùng để duyệt, khóa hoặc xóa thành viên khỏi danh sách lớp học.
 */
@Getter
@Setter
public class ChangeClassMemberStatusRequest {
    // Chỉ chấp nhận một trong 3 trạng thái đích hợp lệ từ phía giáo viên
    @NotNull
    @Pattern(regexp = "APPROVED|BLOCKED|REMOVED")
    private String status;
}
