package com.ctu_cit_nienLuanNganh.toeicLearning.repository.base;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

/**
 * Interface repository nền dùng chung cho các entity trong hệ thống.
 * Đánh dấu @NoRepositoryBean để Spring Data JPA không khởi tạo bean riêng cho interface này.
 */
@NoRepositoryBean
public interface BaseRepository<T, ID> extends JpaRepository<T,ID> {
}
