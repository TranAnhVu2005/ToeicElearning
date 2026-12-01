package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ExamSessionStatus;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.ExamSession;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Truy vấn phiên làm bài thi tạm thời (ExamSession) phục vụ tính năng lưu nháp và tiếp tục làm bài (resume).
 * Cũng cung cấp số liệu lượt bắt đầu thi cho Admin và thao tác gỡ liên kết bài tập khi xóa assignment.
 */
public interface ExamSessionRepository extends JpaRepository<ExamSession, String> {
    // Đếm tổng số phiên làm bài được khởi tạo trong khoảng thời gian [from, to) cho thống kê Admin.
    @Query("SELECT COUNT(s) FROM ExamSession s WHERE s.startedAt >= :from AND s.startedAt < :to")
    long countStartedBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    // Gom nhóm số lượt bắt đầu thi theo từng ngày (native SQL dùng hàm DATE của MySQL/MariaDB) để vẽ biểu đồ.
    @Query(value = "SELECT DATE(started_at) AS metric_date, COUNT(*) AS attempt_count "
            + "FROM exam_session WHERE started_at >= :from AND started_at < :to "
            + "GROUP BY DATE(started_at) ORDER BY DATE(started_at)", nativeQuery = true)
    List<Object[]> countStartedByDay(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    Optional<ExamSession> findFirstByUser_IdAndScopeKeyAndStatusOrderByCreatedAtDesc(
            String userId, String scopeKey, ExamSessionStatus status);

    boolean existsByTest_IdAndStatus(String testId, ExamSessionStatus status);

    boolean existsByTest_IdAndStatusAndExpiresAtAfter(String testId, ExamSessionStatus status, LocalDateTime now);

    void deleteByTest_Id(String testId);

    // Khóa dòng ExamSession thuộc đúng user đang thao tác khi lưu nháp hoặc nộp bài để tránh xung đột cập nhật.
    // Dùng native SQL SELECT ... FOR UPDATE nhằm tránh Hibernate 7.4 sinh "FOR UPDATE OF alias" bị MariaDB từ chối.
    @Query(value = "SELECT s.* FROM exam_session s WHERE s.id = :id AND s.user_id = :userId FOR UPDATE",
            nativeQuery = true)
    Optional<ExamSession> findOwnedForUpdate(@Param("id") String id, @Param("userId") String userId);

    // Đánh dấu hết hạn và xóa dữ liệu nháp (answersJson, targetQuestionIds) của các phiên ACTIVE đã quá expiresAt (chạy định kỳ bởi scheduler).
    @Modifying
    @Transactional
    @Query("update ExamSession s set s.status = :expired, s.answersJson = '{}', s.targetQuestionIds = '[]' "
            + "where s.status = :active and s.expiresAt <= :now")
    int expireAndClearDrafts(@Param("active") ExamSessionStatus active,
                             @Param("expired") ExamSessionStatus expired,
                             @Param("now") java.time.LocalDateTime now);

    // Khi giáo viên xóa bài tập (Assignment), gỡ tham chiếu assignment_id trên các phiên làm bài liên quan thành NULL
    // để giữ lại lịch sử phiên thi mà không vi phạm ràng buộc khóa ngoại.
    @Modifying
    @Query("UPDATE ExamSession s SET s.assignment = NULL WHERE s.assignment.id = :assignmentId")
    int detachAssignment(@Param("assignmentId") String assignmentId);
}
