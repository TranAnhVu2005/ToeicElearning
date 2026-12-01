package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.PrePersist;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

/**
 * Ánh xạ bảng `audit_event` trong MySQL — lưu nhật ký các thao tác nhạy cảm của hệ thống
 * (đăng nhập/đăng ký, đổi mật khẩu, khóa user, duyệt giáo viên, thanh toán PayOS, CRUD đề/lớp/bài tập...).
 * Đánh index theo `occurred_at_utc` và cặp `(target_type, target_id)` để tra cứu nhanh; không lưu mật khẩu, token hay dữ liệu nhạy cảm.
 */
@Entity
@Table(name = "audit_event", indexes = {
        @Index(name = "idx_audit_occurred_utc", columnList = "occurred_at_utc"),
        @Index(name = "idx_audit_target", columnList = "target_type,target_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class AuditEvent extends BaseEntity {
    // Thời điểm phát sinh sự kiện tính theo chuẩn UTC (tự điền trước khi lưu nếu chưa truyền)
    @Column(name = "occurred_at_utc", nullable = false, updatable = false)
    private LocalDateTime occurredAtUtc;

    // ID của người thực hiện thao tác (có thể null nếu là tác vụ hệ thống hoặc đăng nhập thất bại)
    @Column(name = "actor_user_id", length = 36)
    private String actorUserId;

    // Tên hành động được ghi nhận (ví dụ: LOGIN_SUCCESS, USER_LOCKED, PAYMENT_CONFIRMED...)
    @Column(name = "action", nullable = false, length = 80)
    private String action;

    // Loại đối tượng chịu tác động (ví dụ: USER, TEST, CLASSROOM, PAYMENT_TRANSACTION...)
    @Column(name = "target_type", nullable = false, length = 60)
    private String targetType;

    // ID của đối tượng chịu tác động
    @Column(name = "target_id", nullable = false, length = 36)
    private String targetId;

    // Kết quả thao tác (ví dụ: SUCCESS, FAILURE, DENIED)
    @Column(name = "outcome", nullable = false, length = 30)
    private String outcome;

    // Mô tả ngắn tối đa 300 ký tự (không chứa secret, payload thô hay mã lớp)
    @Column(name = "details", length = 300)
    private String details;

    // Tự động gán mốc thời gian UTC trước khi Hibernate INSERT bản ghi
    @PrePersist
    void setOccurrenceTimeIfMissing() {
        if (occurredAtUtc == null) occurredAtUtc = LocalDateTime.now(ZoneOffset.UTC);
    }
}
