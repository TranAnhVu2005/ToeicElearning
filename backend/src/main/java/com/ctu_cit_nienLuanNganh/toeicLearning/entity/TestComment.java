package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `test_comment` trong MySQL — lưu bình luận thảo luận của người dùng dưới mỗi đề thi.
 * Quan hệ khóa ngoại: `test_id` trỏ tới `test` và `user_id` trỏ tới `user` (tác giả bình luận).
 */
@Entity
@Table(name = "test_comment")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class TestComment extends BaseCreatedUpdatedEntity {

    // Đề thi được bình luận
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_id", nullable = false)
    private Test test;

    // Người dùng đăng bình luận (tác giả có quyền sửa/xóa, Admin có quyền xóa kiểm duyệt)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Nội dung bình luận (tối đa 2000 ký tự kiểm tra ở tầng service/DTO)
    @Column(name = "content", nullable = false, columnDefinition = "TEXT")
    private String content;
}
