package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `notification` trong MySQL — lưu thông báo trong ứng dụng gửi tới từng người dùng.
 * Quan hệ khóa ngoại: `user_id` trỏ tới bảng `user` (người nhận thông báo).
 */
@Entity
@Table(name = "notification")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Notification extends BaseCreatedEntity {
    // Người dùng nhận thông báo
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Tiêu đề thông báo
    @Column(name = "title", nullable = false)
    private String title;

    // Nội dung chi tiết thông báo
    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;

    // Trạng thái đã đọc hay chưa (mặc định false khi mới tạo)
    @Builder.Default
    @Column(name = "is_read")
    private Boolean isRead = false;

    // Nhóm danh mục thông báo để lọc trên UI (EXAM, ASSIGNMENT, CLASSROOM, PAYMENT, SYSTEM)
    @Column(name = "type", length = 50)
    private String type;

    // Đường dẫn nội bộ SPA khi người dùng nhấn vào thông báo (ví dụ: /classrooms, /results/...)
    @Column(name = "link", length = 500)
    private String link;
}
