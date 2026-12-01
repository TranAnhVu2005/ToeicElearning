package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDate;

/**
 * Ánh xạ bảng `user` trong MySQL — lưu tài khoản người dùng (học viên, giáo viên, quản trị viên).
 * Quan hệ khóa ngoại: `role_id` trỏ tới bảng `role`.
 * Các cột unique: `user_email`, `user_numberphone`, `google_sub`.
 * Các thông tin nhạy cảm (`userPassword`, `googleSub`, `authVersion`) đều gắn `@JsonIgnore` để không bao giờ bị serialize ra JSON.
 */
@Entity
@Table(name= "user")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class User extends BaseCreatedUpdatedEntity {
    // Họ và tên hiển thị của người dùng
    @Column(name = "user_name", nullable = false)
    private String userName;

    // Email đăng nhập duy nhất (dùng cả cho đăng nhập thường, Google OIDC và gửi thông báo lớp học)
    @Column(name = "user_email", nullable = false, unique = true)
    private String userEmail;

    // Số điện thoại duy nhất (có thể null, nhất là tài khoản đăng ký qua Google)
    @Column(name = "user_numberphone", unique = true)
    private String userNumberphone;

    // Mật khẩu đã băm BCrypt (@JsonIgnore để không bao giờ trả về client)
    @JsonIgnore
    @Column(name = "user_password")
    private String userPassword;

    // URL ảnh đại diện của người dùng
    @Column(name = "user_avatar")
    private String userAvatar;

    // Nhà cung cấp xác thực: LOCAL (tài khoản mật khẩu) hoặc GOOGLE
    @Builder.Default
    @Column(name = "auth_provider")
    private String authProvider = "LOCAL";

    // Định danh subject (sub) bất biến từ Google OIDC để nhận diện ổn định kể cả khi user đổi tên/ảnh (unique, @JsonIgnore)
    @JsonIgnore
    @Column(name = "google_sub", unique = true, length = 255)
    private String googleSub;

    // Cờ khóa tài khoản do Admin bật/tắt; khi true mọi request có JWT đều bị chặn với mã 403 USER_ACCOUNT_LOCKED
    @Builder.Default
    @Column(name = "is_locked")
    private Boolean isLocked = false;

    // Phiên bản xác thực của user — tăng lên khi đổi mật khẩu, khóa tài khoản hoặc đổi role để vô hiệu hóa toàn bộ JWT cũ
    @JsonIgnore
    @Builder.Default
    @Column(name = "auth_version", nullable = false, columnDefinition = "INT NOT NULL DEFAULT 0")
    private Integer authVersion = 0;

    // Chuỗi ngày học/làm bài liên tiếp hiện tại (tăng khi nộp bài vào ngày kế tiếp, reset về 1 nếu bị gián đoạn)
    @Builder.Default
    @Column(name = "current_streak")
    private Integer currentStreak = 0;

    // Kỷ lục chuỗi ngày học liên tiếp cao nhất từng đạt được
    @Builder.Default
    @Column(name = "highest_streak")
    private Integer highestStreak = 0;

    // Điểm tích lũy tổng hợp của người dùng từ các lượt làm bài
    @Builder.Default
    @Column(name = "total_score")
    private Integer totalScore = 0;

    // Ngày gần nhất người dùng có hoạt động nộp bài (dùng để tính currentStreak)
    @Column(name = "last_active_date")
    private LocalDate lastActiveDate;

    // Cơ chế tải lười (LAZY): Hibernate chỉ truy vấn bảng role khi code gọi user.getRole()
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name= "role_id", nullable = false) // Khóa ngoại bắt buộc trỏ tới vai trò trong bảng role
    private Role role;
}
