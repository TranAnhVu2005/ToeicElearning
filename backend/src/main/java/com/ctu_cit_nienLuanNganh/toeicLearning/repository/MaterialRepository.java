package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Material;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Truy vấn tài liệu học tập PDF (Material) gắn với từng lớp học.
 * Dùng cho luồng giáo viên upload/xóa tài liệu, kiểm tra hạn mức lưu trữ và học viên xem/tải tài liệu trong lớp.
 */
public interface MaterialRepository extends BaseRepository<Material, String> {
    // Tính tổng dung lượng đã lưu (byte) của một lớp để kiểm tra quota trước khi cho phép upload file mới;
    // các bản ghi cũ chưa lưu size_bytes được ước lượng mặc định 10MB (10485760 bytes) để tránh vượt ngưỡng.
    @Query(value = "SELECT COALESCE(SUM(COALESCE(size_bytes, 10485760)), 0) FROM material WHERE class_id = :classroomId",
            nativeQuery = true)
    long sumStoredBytesByClassroom(@Param("classroomId") String classroomId);

    List<Material> findByClassroom_IdAndActiveTrueOrderByCreatedAtDesc(String classroomId);
    List<Material> findByClassroom_IdAndActiveTrueAndAssignmentAttachmentFalseOrderByCreatedAtDesc(String classroomId);
    Optional<Material> findByIdAndClassroom_IdAndActiveTrue(String id, String classroomId);
}
