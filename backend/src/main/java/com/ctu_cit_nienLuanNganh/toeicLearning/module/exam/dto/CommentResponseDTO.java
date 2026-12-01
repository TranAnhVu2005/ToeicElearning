package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Dữ liệu bình luận trả về cho tab Thảo luận ở trang chi tiết đề thi.
 * Được map từ TestComment trong ExamServiceImpl để hiển thị thông tin người đăng và badge vai trò.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CommentResponseDTO {
    private String id;
    private String testId;
    private String userId;
    private String userName;
    private String userAvatar;
    private String roleName;    // Nhãn hiển thị ngắn gọn: ADMIN, TEACHER hoặc USER
    private boolean isOfficial; // true nếu người bình luận là ADMIN hoặc TEACHER để UI gắn huy hiệu chính thức
    private String content;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
