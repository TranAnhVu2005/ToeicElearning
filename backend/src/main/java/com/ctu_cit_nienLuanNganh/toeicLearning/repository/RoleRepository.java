package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Role;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Truy vấn bảng vai trò người dùng (Role: ROLE_USER, ROLE_TEACHER, ROLE_ADMIN).
 * Dùng khi đăng ký tài khoản mặc định, seed dữ liệu hoặc nâng vai trò sau khi duyệt hồ sơ giáo viên.
 */
@Repository
public interface RoleRepository extends BaseRepository<Role, String> {
    Optional<Role> findByRoleName(String roleName);
}
