package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedEntity;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;
import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `test_result` trong MySQL — lưu kết quả một lần nộp bài thi/luyện tập hoặc bài tập dạng đề TOEIC.
 * Kế thừa BaseCreatedEntity vì bảng này chỉ lưu `created_at` (không có `updated_at`).
 * Quan hệ khóa ngoại: `user_id` -> `user`, `test_id` -> `test`, `part_id` -> `part` (khi luyện 1 Part),
 * `assignment_id` -> `assignment` (nếu nộp bài tập lớp), `source_result_id` -> `test_result` (nếu làm lại câu sai).
 * Ràng buộc unique `uk_test_result_user_submission` trên `(user_id, submission_key)` chống nộp trùng khi client retry.
 */
@Entity
@Table(name = "test_result", indexes = @Index(name = "idx_test_result_created_at", columnList = "created_at"),
        uniqueConstraints = @UniqueConstraint(name = "uk_test_result_user_submission", columnNames = {"user_id", "submission_key"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class TestResult extends BaseCreatedEntity { // Dùng BaseCreatedEntity vì bảng này chỉ có created_at, không có updated_at trong SQL
    // Mã idempotency do client/session sinh cho mỗi lượt nộp để tránh tạo 2 bản ghi khi mạng lag gửi lại request
    @Column(name = "submission_key", length = 36)
    private String submissionKey;

    // Điểm quy đổi phần Listening (5–495 với Full Test, null nếu chỉ luyện Part)
    @Column(name = "listening_score")
    private Integer listeningScore;

    // Điểm quy đổi phần Reading (5–495 với Full Test, null nếu chỉ luyện Part)
    @Column(name = "reading_score")
    private Integer readingScore;

    // Tổng điểm bài làm (10–990 với Full Test, hoặc số câu đúng với chế độ luyện tập)
    @Column(name = "total_score")
    private Integer totalScore;

    // Cách diễn giải điểm khi review: ESTIMATED_TOEIC (Full Test 200 câu) hoặc RAW_COUNT (luyện Part / dưới 200 câu)
    @Column(name = "score_type", length = 32)
    private String scoreType;

    // Số câu trả lời đúng thực tế
    @Column(name = "correct_count")
    private Integer correctCount;

    // Tổng số câu trong phạm vi lượt làm bài này
    @Column(name = "total_count", nullable = false)
    private Integer totalCount;

    // Thời gian làm bài thực tế tính bằng giây
    @Column(name = "total_time", nullable = false)
    private Integer totalTime;

    // Nhận xét của giáo viên (khi bài làm gắn với Assignment của lớp học)
    @Column(name = "teacher_comment", columnDefinition = "TEXT")
    private String teacherComment;

    // Bài tập lớp học tương ứng (null nếu học viên tự luyện ngoài lớp)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignment_id")
    private Assignment assignment;

    // Bản chụp hạn nộp của assignment ngay lúc học viên nộp để giữ bằng chứng đối soát nếu giáo viên gia hạn sau đó
    @Column(name = "assignment_deadline_snapshot")
    private LocalDateTime assignmentDeadlineSnapshot;

    // Cờ đánh dấu bài nộp trễ hạn (do server tính tại thời điểm nộp bài)
    @Column(name = "assignment_late")
    private Boolean assignmentLate;

    // Kết quả gốc nếu đây là lượt luyện lại các câu đã làm sai từ một lần thi trước
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "source_result_id")
    private TestResult sourceResult;

    // Học viên thực hiện bài thi
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    // Đề thi được làm
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_id")
    private Test test;

    // Part cụ thể (nếu chỉ luyện riêng 1 Part)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "part_id")
    private Part part;

    // Các phiên làm bài đã liên kết tới kết quả này
    @OneToMany(mappedBy = "testResult")
    private java.util.List<ExamSession> examSessions;
}
