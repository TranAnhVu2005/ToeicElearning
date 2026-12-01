package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `role` trong MySQL — danh mục vai trò phân quyền của hệ thống
 * gồm `ROLE_USER`, `ROLE_TEACHER` và `ROLE_ADMIN`.
 */
@Entity
@Table(name= "role")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Role extends BaseCreatedUpdatedEntity {
    // Tên vai trò theo chuẩn Spring Security (ROLE_USER, ROLE_TEACHER, ROLE_ADMIN)
    @Column(name = "role_name", nullable = false)
    private String roleName;
}
