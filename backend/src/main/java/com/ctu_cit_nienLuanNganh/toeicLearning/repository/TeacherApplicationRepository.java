package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TeacherApplicationStatus;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.TeacherApplication;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Truy vấn hồ sơ đăng ký làm giáo viên (TeacherApplication).
 * Phục vụ luồng nộp hồ sơ + thanh toán phí xét duyệt của người dùng và màn hình duyệt/từ chối của Admin.
 */
public interface TeacherApplicationRepository extends BaseRepository<TeacherApplication, String> {
    // Khóa dòng hồ sơ khi Admin duyệt/từ chối hoặc khi PayOS callback cập nhật trạng thái thanh toán để tránh xử lý trùng.
    // Dùng native SQL SELECT ... FOR UPDATE vì Hibernate 7.4 sinh "FOR UPDATE OF alias" gây lỗi trên MariaDB.
    @Query(value = "SELECT a.* FROM teacher_application a WHERE a.id = :id FOR UPDATE", nativeQuery = true)
    Optional<TeacherApplication> findForUpdate(@Param("id") String id);

    Optional<TeacherApplication> findTopByUser_IdOrderByCreatedAtDesc(String userId);
    Page<TeacherApplication> findByStatus(TeacherApplicationStatus status, Pageable pageable);
    Page<TeacherApplication> findAllByOrderByCreatedAtDesc(Pageable pageable);
    Optional<TeacherApplication> findByIdAndUser_Id(String id, String userId);
}
