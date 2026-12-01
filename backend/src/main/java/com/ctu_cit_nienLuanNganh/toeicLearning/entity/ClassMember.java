package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `class_member` trong MySQL — bảng trung gian quản lý học viên tham gia lớp học.
 * Quan hệ khóa ngoại: `class_id` trỏ tới `classroom` và `student_id` trỏ tới `user`.
 * Ràng buộc unique `uk_class_member_class_student` trên cặp `(class_id, student_id)` đảm bảo mỗi học viên chỉ có 1 dòng trạng thái trong 1 lớp.
 */
@Entity
@Table(name = "class_member", uniqueConstraints = {
        @UniqueConstraint(name = "uk_class_member_class_student", columnNames = {"class_id", "student_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class ClassMember extends BaseEntity {
    // Lớp học mà học viên đăng ký hoặc được mời vào
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "class_id", nullable = false)
    private Classroom classroom;

    // Tài khoản học viên
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    // Trạng thái thành viên trong lớp: PENDING (chờ duyệt), APPROVED (đã duyệt), BLOCKED (bị chặn), REMOVED (đã xóa khỏi lớp)
    @Builder.Default
    @Column(name = "status", length = 20)
    private String status = "PENDING";

    // Thời điểm học viên gửi yêu cầu tham gia hoặc được thêm vào lớp
    @CreationTimestamp
    @Column(name = "joined_at", updatable = false)
    private LocalDateTime joinedAt;
}
