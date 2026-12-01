package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TeacherApplicationStatus;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `teacher_application` trong MySQL — lưu hồ sơ đăng ký nâng cấp tài khoản lên giáo viên (`ROLE_TEACHER`).
 * Quan hệ khóa ngoại: `user_id` (người nộp hồ sơ) và `reviewed_by_id` (Admin duyệt/từ chối) đều trỏ tới `user`.
 * Luồng trạng thái: thanh toán phí qua PayOS xong chuyển `PENDING_REVIEW`, Admin duyệt mới chuyển `APPROVED` và cấp quyền giáo viên.
 */
@Entity
@Table(name = "teacher_application")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class TeacherApplication extends BaseCreatedUpdatedEntity {
    // Tài khoản học viên gửi hồ sơ đăng ký làm giáo viên
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Thư giới thiệu / kinh nghiệm giảng dạy của ứng viên (tối đa 1000 ký tự)
    @Column(name = "statement", length = 1000)
    private String statement;

    // Trạng thái hồ sơ: PENDING_PAYMENT (chờ đóng phí), PENDING_REVIEW (chờ Admin duyệt), APPROVED, REJECTED
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 24)
    private TeacherApplicationStatus status;

    // Tài khoản Admin đã duyệt hoặc từ chối hồ sơ
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by_id")
    private User reviewedBy;

    // Thời điểm Admin xử lý hồ sơ
    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    // Lý do duyệt hoặc từ chối do Admin ghi nhận
    @Column(name = "review_reason", length = 500)
    private String reviewReason;
}
