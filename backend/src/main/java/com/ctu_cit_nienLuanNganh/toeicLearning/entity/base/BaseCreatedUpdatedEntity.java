package com.ctu_cit_nienLuanNganh.toeicLearning.entity.base;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiViews;
import com.fasterxml.jackson.annotation.JsonView;
import jakarta.persistence.Column;
import jakarta.persistence.MappedSuperclass;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Lớp cha kế thừa BaseCreatedEntity và bổ sung cột updated_at tự động cập nhật mỗi lần bản ghi thay đổi.
 * Dùng cho các bảng cần theo dõi cả ngày tạo lẫn ngày sửa như user, test, classroom, assignment, exam_session...
 */
@MappedSuperclass // Annotation giúp Spring Data JPA biết đây là lớp kế thừa, không ánh xạ thành bảng riêng
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder // Annotation giúp lớp con dùng Builder để khởi tạo luôn các trường của lớp cha
public abstract class BaseCreatedUpdatedEntity extends BaseCreatedEntity {
    // Thời điểm chỉnh sửa gần nhất, tự động cập nhật bởi Hibernate
    @UpdateTimestamp
    @JsonView(ApiViews.Public.class)
    @Column(name="updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
