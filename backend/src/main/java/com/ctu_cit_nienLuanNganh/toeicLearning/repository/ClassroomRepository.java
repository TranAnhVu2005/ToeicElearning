package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Classroom;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Truy vấn dữ liệu lớp học (Classroom) của giáo viên.
 * Dùng để liệt kê lớp theo giáo viên, tra cứu theo mã lớp và khóa lớp học khi kiểm tra sĩ số/dung lượng lưu trữ.
 */
public interface ClassroomRepository extends BaseRepository<Classroom, String> {
    List<Classroom> findByTeacher_IdOrderByCreatedAtDesc(String teacherId);
    Optional<Classroom> findByClassCode(String classCode);

    // Khóa bản ghi lớp học theo class_code khi học viên xin vào lớp để kiểm tra giới hạn sĩ số an toàn trước race condition.
    // Dùng native SQL SELECT ... FOR UPDATE nhằm tránh lỗi cú pháp "FOR UPDATE OF alias" của Hibernate 7.4 trên MariaDB.
    @Query(value = "SELECT c.* FROM classroom c WHERE c.class_code = :classCode FOR UPDATE", nativeQuery = true)
    Optional<Classroom> findByClassCodeForUpdate(@Param("classCode") String classCode);

    // Khóa bản ghi lớp học theo id khi upload tài liệu (kiểm tra quota dung lượng) hoặc cập nhật lớp.
    // Dùng native SQL SELECT ... FOR UPDATE để tương thích MariaDB/Hibernate 7.4.
    @Query(value = "SELECT c.* FROM classroom c WHERE c.id = :classroomId FOR UPDATE", nativeQuery = true)
    Optional<Classroom> findByIdForUpdate(@Param("classroomId") String classroomId);

    boolean existsByClassCode(String classCode);
}
