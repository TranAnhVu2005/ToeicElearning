package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `user_presence` trong MySQL — ghi nhận mốc heartbeat gần nhất của người dùng để thống kê số người đang hoạt động.
 * Dùng quan hệ 1-1 chia sẻ khóa chính với `user` thông qua `@MapsId` (`user_id` vừa là PK vừa là FK).
 * Đánh index `idx_user_presence_last_seen` trên `last_seen_at` để đếm nhanh số user active trong cửa sổ 5 phút gần nhất.
 */
@Entity
@Table(name = "user_presence", indexes = @Index(name = "idx_user_presence_last_seen", columnList = "last_seen_at"))
@Getter
@Setter
@NoArgsConstructor
public class UserPresence {
    // Khóa chính trùng với user.id nhờ @MapsId
    @Id
    @Column(name = "user_id", length = 36, nullable = false)
    private String userId;

    // Liên kết 1-1 tới tài khoản người dùng
    @MapsId
    @OneToOne
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Thời điểm nhận tín hiệu heartbeat gần nhất (hệ thống giới hạn ghi tối đa mỗi phút một lần/user)
    @Column(name = "last_seen_at", nullable = false)
    private LocalDateTime lastSeenAt;
}
