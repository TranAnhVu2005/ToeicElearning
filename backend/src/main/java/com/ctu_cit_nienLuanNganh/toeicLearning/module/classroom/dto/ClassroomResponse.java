package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;

/**
 * Thông tin lớp học trả về cho giao diện danh sách lớp và header lớp học.
 */
@Value
@Builder
public class ClassroomResponse {
    String id;
    String className;
    String description;
    // Chỉ trả mã tham gia cho giáo viên chủ lớp; với học viên sẽ là null
    String classCode;
    // Màu chủ đề giao diện lớp (8 giá trị preset hoặc null nếu dùng mặc định)
    String themeColor;
    // Ảnh bìa lớp học (dạng preset:*, URL Cloudinary hoặc /api/media/local/...)
    String bannerUrl;
    String teacherName;
    String teacherEmail;
    // OWNED nếu là giáo viên chủ lớp; ngược lại là trạng thái membership (PENDING/APPROVED/BLOCKED)
    String status;
    Long approvedMemberCount;
    // Số yêu cầu đang chờ duyệt (chỉ trả về cho giáo viên chủ lớp)
    Long pendingMemberCount;
    LocalDateTime createdAt;
}
