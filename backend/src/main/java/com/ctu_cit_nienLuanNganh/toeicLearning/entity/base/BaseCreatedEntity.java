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
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Lớp cha kế thừa BaseEntity và bổ sung cột created_at tự động gán khi tạo bản ghi.
 * Dùng cho các bảng chỉ cần thời điểm tạo mà không cập nhật lại sau đó như test_result, material, notification, test_entitlement, exam_media_asset.
 */
@MappedSuperclass // Annotation giúp Spring Data JPA biết đây là lớp kế thừa, không ánh xạ thành bảng riêng
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder // Annotation giúp lớp con dùng Builder để khởi tạo luôn các trường của lớp cha
public abstract class BaseCreatedEntity extends BaseEntity {
    // Thời điểm tạo bản ghi (không cho phép cập nhật lại), xuất ra ở mọi JsonView từ Public trở lên
    @CreationTimestamp
    @JsonView(ApiViews.Public.class)
    @Column(name="created_at", updatable = false, nullable = false)
    private LocalDateTime createdAt;
}
