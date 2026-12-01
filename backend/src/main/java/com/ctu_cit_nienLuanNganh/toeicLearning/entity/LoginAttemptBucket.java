package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `auth_login_attempt` trong MySQL — lưu bộ đếm giới hạn tốc độ (rate limit) cho các endpoint nhạy cảm
 * như đăng nhập, đăng ký, upload media... Không kế thừa BaseEntity vì dùng trực tiếp `bucket_key` làm khóa chính.
 */
@Entity
@Table(name = "auth_login_attempt")
@Getter
@Setter
@NoArgsConstructor
public class LoginAttemptBucket {
    // Khóa bucket đã băm SHA-256 từ scope API và IP/định danh/actor (không lưu IP hay email thô để bảo mật)
    @Id
    @Column(name = "bucket_key", length = 64, nullable = false)
    private String bucketKey;

    // Số lần thử trong cửa sổ thời gian hiện tại
    @Column(name = "attempt_count", nullable = false)
    private Integer attemptCount;

    // Mốc bắt đầu cửa sổ đếm rate limit (dùng để reset bộ đếm và dọn các bucket quá hạn)
    @Column(name = "window_started_at", nullable = false)
    private LocalDateTime windowStartedAt;
}
