package com.ctu_cit_nienLuanNganh.toeicLearning.module.user.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;

/**
 * Thông tin hồ sơ cá nhân trả về cho client qua GET /api/user/me và PATCH /api/user/updateprofile.
 */
@Data
@Builder
public class UserResponseDTO {
    private String id;
    private String userName;
    private String userEmail;
    private String userNumberphone;
    private String userAvatar;
    private String role;
    private Integer currentStreak;      // Số ngày học/làm bài liên tiếp hiện tại
    private Integer highestStreak;      // Chuỗi ngày liên tiếp cao nhất từng đạt
    private Integer totalScore;         // Tổng điểm tích lũy của người học
    private LocalDate lastActiveDate;   // Ngày làm bài gần nhất dùng để tính streak
    private boolean hasLocalPassword;   // True nếu tài khoản đã có mật khẩu cục bộ (dùng cho form Đổi mật khẩu)
    private boolean canSetLocalPassword;// True nếu là tài khoản Google-only chưa đặt mật khẩu cục bộ
}
