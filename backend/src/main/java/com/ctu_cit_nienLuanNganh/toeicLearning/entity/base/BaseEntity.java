package com.ctu_cit_nienLuanNganh.toeicLearning.entity.base;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import com.fasterxml.jackson.annotation.JsonView;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiViews;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.UuidGenerator;

/**
 * Lớp cha dùng chung cho các Entity có khóa chính UUID (không tạo bảng riêng trong MySQL nhờ @MappedSuperclass).
 * Dùng cho các bảng không cần lưu created_at/updated_at như user_answer, payment_transaction, class_member, audit_event.
 */
@MappedSuperclass
@NoArgsConstructor
@Getter
@Setter
@SuperBuilder
public abstract class BaseEntity {
    // Khóa chính UUID 36 ký tự sinh tự động, gắn @JsonView(Public) để luôn xuất hiện ở mọi API có dùng JsonView
    @Id
    @GeneratedValue
    @UuidGenerator
    @Column(name="id",updatable = false, nullable = false, length = 36)
    @JsonView(ApiViews.Public.class)
    private String id;
}
