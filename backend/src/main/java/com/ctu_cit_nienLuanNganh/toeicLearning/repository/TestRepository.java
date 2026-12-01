package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TestStatus;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Test;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * Truy vấn đề thi TOEIC (Test), bao gồm cả đề public trên catalog và đề riêng do giáo viên tạo cho lớp học.
 */
public interface TestRepository extends BaseRepository<Test, String>{
    Page<Test> findByClassroom_IdAndOwnerTeacher_Id(String classroomId, String teacherId, Pageable pageable);
    java.util.Optional<Test> findByIdAndClassroom_IdAndOwnerTeacher_Id(String id, String classroomId, String teacherId);
    java.util.List<Test> findByClassroom_IdAndOwnerTeacher_Id(String classroomId, String teacherId);
    Page<Test> findByStatus(TestStatus status, Pageable pageable);
    Page<Test> findByStatusAndClassroomIsNull(TestStatus status, Pageable pageable);

    // Lọc danh sách đề public trên catalog (classroom IS NULL) ngay trong DB trước khi phân trang:
    // - Lọc theo trạng thái (PUBLISHED), cờ VIP (tất cả / VIP / miễn phí) và từ khóa tiêu đề.
    // - Lọc category: ALL (không lọc), FULL (đủ 200 câu hỏi), LISTENING (có Part 1-4), READING (có Part 5-7).
    // Có countQuery tường minh đồng bộ điều kiện lọc để tổng số trang/bản ghi phân trang khớp chính xác.
    @Query(value = "SELECT DISTINCT t FROM Test t WHERE t.status = :status AND t.classroom IS NULL " +
            "AND (:isVip IS NULL OR (:isVip = true AND t.isVip = true) OR (:isVip = false AND (t.isVip = false OR t.isVip IS NULL))) " +
            "AND (:category = 'ALL' " +
            "OR (:category = 'FULL' " +
            "AND (SELECT COUNT(q) FROM Question q JOIN q.contextQuestion cq WHERE cq.test = t) = 200) " +
            "OR (:category = 'LISTENING' " +
            "AND EXISTS (SELECT cq.id FROM ContextQuestion cq WHERE cq.test = t AND cq.part.namePart IN ('Part 1','Part 2','Part 3','Part 4'))) " +
            "OR (:category = 'READING' " +
            "AND EXISTS (SELECT cq.id FROM ContextQuestion cq WHERE cq.test = t AND cq.part.namePart IN ('Part 5','Part 6','Part 7')))) " +
            "AND (:keyword = '' OR LOWER(t.titleTest) LIKE LOWER(CONCAT('%', :keyword, '%'))) ",
            countQuery = "SELECT COUNT(DISTINCT t.id) FROM Test t WHERE t.status = :status AND t.classroom IS NULL " +
                    "AND (:isVip IS NULL OR (:isVip = true AND t.isVip = true) OR (:isVip = false AND (t.isVip = false OR t.isVip IS NULL))) " +
                    "AND (:category = 'ALL' " +
                    "OR (:category = 'FULL' " +
                    "AND (SELECT COUNT(q) FROM Question q JOIN q.contextQuestion cq WHERE cq.test = t) = 200) " +
                    "OR (:category = 'LISTENING' " +
                    "AND EXISTS (SELECT cq.id FROM ContextQuestion cq WHERE cq.test = t AND cq.part.namePart IN ('Part 1','Part 2','Part 3','Part 4'))) " +
                    "OR (:category = 'READING' " +
                    "AND EXISTS (SELECT cq.id FROM ContextQuestion cq WHERE cq.test = t AND cq.part.namePart IN ('Part 5','Part 6','Part 7')))) " +
                    "AND (:keyword = '' OR LOWER(t.titleTest) LIKE LOWER(CONCAT('%', :keyword, '%')))" )
    Page<Test> findCatalogTests(@Param("status") TestStatus status, @Param("category") String category,
                                @Param("isVip") Boolean isVip,
                                @Param("keyword") String keyword, Pageable pageable);
    Page<Test> findByStatusAndClassroomIsNullAndIsVipFalse(TestStatus status, Pageable pageable);
    Page<Test> findByStatusAndClassroom_IdAndOwnerTeacher_IdAndIsVipFalse(TestStatus status, String classroomId, String teacherId, Pageable pageable);

    // Lấy các đề không phải VIP đã xuất bản mà giáo viên được phép giao bài tập cho lớp:
    // gồm đề công khai (classroom IS NULL) hoặc đề riêng do chính giáo viên tạo trong lớp đó.
    @Query("SELECT t FROM Test t WHERE t.status = :status AND t.isVip = false AND (t.classroom IS NULL OR (t.classroom.id = :classroomId AND t.ownerTeacher.id = :teacherId))")
    Page<Test> findAssignableByStatus(@Param("status") TestStatus status, @Param("classroomId") String classroomId,
                                      @Param("teacherId") String teacherId, Pageable pageable);
    Page<Test> findByTitleTestContainingIgnoreCaseAndStatus(String titleTest, TestStatus status, Pageable pageable);
    Page<Test> findByTitleTestContainingIgnoreCaseAndStatusAndClassroomIsNull(String titleTest, TestStatus status, Pageable pageable);

    // Khóa dòng đề thi khi cập nhật hoặc xóa để tránh sửa/xóa đồng thời.
    // Dùng native SQL SELECT ... FOR UPDATE nhằm tránh Hibernate 7.4 sinh "FOR UPDATE OF alias" gây lỗi trên MariaDB.
    @Query(value = "SELECT t.* FROM test t WHERE t.id = :id FOR UPDATE", nativeQuery = true)
    java.util.Optional<Test> findForUpdateById(@Param("id") String id);

    boolean existsByCoverImageUrlAndIdNot(String coverImageUrl, String id);
}
