package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ExamSessionStatus;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `exam_session` trong MySQL — lưu phiên làm bài đang diễn ra để hỗ trợ lưu nháp đáp án và khôi phục khi F5/vào lại phòng thi.
 * Quan hệ khóa ngoại: gắn với `user` (`user_id`), `test` (`test_id`), tùy chọn `assignment` (`assignment_id`),
 * `source_result` (làm lại câu sai từ kết quả trước) và `test_result` (kết quả tạo ra sau khi nộp).
 * Đánh index theo `(user_id, status)` và `expires_at` để tìm phiên ACTIVE và chạy job dọn phiên hết hạn mỗi 5 phút.
 */
@Entity
@Table(name = "exam_session", indexes = {
        @Index(name = "idx_exam_session_user_status", columnList = "user_id,status"),
        @Index(name = "idx_exam_session_expires_at", columnList = "expires_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class ExamSession extends BaseCreatedUpdatedEntity {
    // Người dùng đang làm bài
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Đề thi đang thực hiện
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "test_id", nullable = false)
    private Test test;

    // Bài tập lớp học tương ứng (null nếu làm đề tự do ngoài lớp)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignment_id")
    private Assignment assignment;

    // Kết quả cũ làm nguồn khi người dùng luyện lại các câu sai (wrong-answer retry)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "source_result_id")
    private TestResult sourceResult;

    // Khóa định danh phạm vi phiên thi (hash từ testId, danh sách Part/chế độ làm, assignmentId, sourceResultId) để resume đúng phiên
    @Column(name = "scope_key", nullable = false, length = 64)
    private String scopeKey;

    // Dấu vân tay (SHA-256) cấu trúc câu hỏi đề thi tại lúc mở phiên, giúp phát hiện nếu đề bị chỉnh sửa giữa chừng
    @Column(name = "test_content_fingerprint", length = 64, nullable = false)
    private String testContentFingerprint;

    // Thời điểm bắt đầu tính giờ làm bài trên server
    @Column(name = "started_at", nullable = false)
    private LocalDateTime startedAt;

    // Thời điểm hết hạn phiên (full test 120 phút + 2 phút grace nộp, bài tập theo deadline/late policy, luyện Part 24 giờ)
    @Column(name = "expires_at", nullable = false)
    private LocalDateTime expiresAt;

    // Giới hạn thời gian làm bài tính bằng giây (null với chế độ luyện không giới hạn thời gian dùng stopwatch)
    @Column(name = "duration_limit_seconds")
    private Integer durationLimitSeconds;

    // Trạng thái phiên: ACTIVE (đang làm), SUBMITTED (đã nộp), CANCELLED (thoát hủy), EXPIRED (quá hạn bị dọn)
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private ExamSessionStatus status;

    // Danh sách JSON các questionId thuộc phạm vi phiên này (cố định tập câu hỏi cần chấm khi nộp)
    @Column(name = "target_question_ids", nullable = false, columnDefinition = "LONGTEXT")
    private String targetQuestionIds;

    // JSON lưu nháp các lựa chọn A–D và câu đánh dấu của người dùng (tuyệt đối không lưu đáp án đúng)
    @Column(name = "answers_json", nullable = false, columnDefinition = "LONGTEXT")
    private String answersJson;

    // Thời điểm lưu nháp đáp án gần nhất
    @Column(name = "last_saved_at", nullable = false)
    private LocalDateTime lastSavedAt;

    // Bản ghi kết quả được tạo ra khi phiên chuyển sang SUBMITTED
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_result_id")
    private TestResult testResult;
}
