package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Assignment;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/**
 * Truy vấn dữ liệu bài tập (Assignment) trong lớp học.
 * Được ClassroomService / AssignmentService gọi để lấy danh sách bài tập còn hiệu lực, kiểm tra ràng buộc đề thi/tài liệu đính kèm.
 */
public interface AssignmentRepository extends BaseRepository<Assignment, String> {
    List<Assignment> findByClassroom_IdAndIsActiveTrueOrderByDeadlineAsc(String classroomId);
    java.util.Optional<Assignment> findByIdAndIsActiveTrue(String id);

    // Dùng native SQL SELECT ... FOR UPDATE thay cho @Lock của JPA để tương thích MariaDB/Hibernate 7.4
    // (tránh lỗi cú pháp "FOR UPDATE OF alias" khi khóa dòng bài tập lúc cập nhật hoặc xóa).
    @Query(value = "SELECT a.* FROM assignment a WHERE a.id = :id FOR UPDATE", nativeQuery = true)
    java.util.Optional<Assignment> findByIdForUpdate(@Param("id") String id);

    boolean existsByTest_Id(String testId);

    List<Assignment> findByMaterial_Id(String materialId);
    boolean existsByMaterial_IdAndIsActiveTrue(String materialId);
    boolean existsByMaterial_IdAndIdNot(String materialId, String assignmentId);
}
