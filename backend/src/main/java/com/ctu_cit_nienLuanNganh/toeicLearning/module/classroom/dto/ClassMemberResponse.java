package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;

/**
 * Thông tin một thành viên trong lớp học (tab Mọi người) trả về cho giáo viên quản lý.
 */
@Value
@Builder
public class ClassMemberResponse {
    // ID bản ghi ClassMember (dùng để giáo viên duyệt/khóa/xóa thành viên)
    String id;
    String studentId;
    String studentName;
    String studentEmail;
    // Trạng thái thành viên: PENDING, APPROVED, BLOCKED hoặc REMOVED
    String status;
    LocalDateTime joinedAt;
}
