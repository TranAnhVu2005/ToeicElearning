package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.TestResult;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Truy vấn kết quả làm bài thi TOEIC (TestResult).
 * Phục vụ trang lịch sử thi cá nhân, chấm/nhận xét bài tập lớp học, thống kê Admin và gỡ liên kết khi xóa assignment.
 */
@Repository
public interface TestResultRepository extends BaseRepository<TestResult, String> {
    // Lấy toàn bộ lịch sử làm bài của học viên (mới nhất xếp trước) cho trang hồ sơ cá nhân.
    List<TestResult> findByUserIdOrderByCreatedAtDesc(String userId);

    // Lọc lịch sử làm bài theo từng đề thi cụ thể của học viên cho trang chi tiết đề.
    List<TestResult> findByUserIdAndTestIdOrderByCreatedAtDesc(String userId, String testId);
    Optional<TestResult> findByIdAndUserId(String id, String userId);
    Optional<TestResult> findBySubmissionKeyAndUserId(String submissionKey, String userId);
    boolean existsByTestId(String testId);
    List<TestResult> findByAssignmentIdAndUserIdOrderByCreatedAtDesc(String assignmentId, String userId);
    List<TestResult> findByAssignmentIdOrderByCreatedAtDesc(String assignmentId);

    // Tính tổng điểm và số bài đã được giáo viên nhận xét (teacherComment khác rỗng) của một bài tập
    // để phục vụ thống kê điểm trung bình trên màn hình lớp học.
    @Query("SELECT SUM(r.totalScore), COUNT(r) FROM TestResult r " +
            "WHERE r.assignment.id = :assignmentId AND r.user.id IN :studentIds " +
            "AND r.teacherComment IS NOT NULL AND TRIM(r.teacherComment) <> '' AND r.totalScore IS NOT NULL")
    List<Object[]> summarizeReviewedScores(@Param("assignmentId") String assignmentId,
                                           @Param("studentIds") java.util.Collection<String> studentIds);

    // Đếm tổng số lượt nộp bài hoàn tất trong khoảng [from, to) cho dashboard Admin.
    @Query("SELECT COUNT(r) FROM TestResult r WHERE r.createdAt >= :from AND r.createdAt < :to")
    long countSubmittedBetween(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    // Gom nhóm số lượt nộp bài theo từng ngày bằng native SQL (dùng hàm DATE của MySQL/MariaDB) để vẽ biểu đồ.
    @Query(value = "SELECT DATE(created_at) AS metric_date, COUNT(*) AS attempt_count " +
            "FROM test_result WHERE created_at >= :from AND created_at < :to " +
            "GROUP BY DATE(created_at) ORDER BY DATE(created_at)", nativeQuery = true)
    List<Object[]> countSubmittedByDay(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);

    // Khi giáo viên xóa bài tập (Assignment), giữ lại lịch sử kết quả thi của học viên bằng cách gán assignment = NULL
    // thay vì xóa bỏ dữ liệu điểm số đã làm.
    @Modifying
    @Query("UPDATE TestResult r SET r.assignment = NULL WHERE r.assignment.id = :assignmentId")
    int detachAssignment(@Param("assignmentId") String assignmentId);
}
