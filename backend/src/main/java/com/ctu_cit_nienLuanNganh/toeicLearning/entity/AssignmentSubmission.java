package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `assignment_submission` trong MySQL — lưu bài nộp dạng tệp PDF của học viên cho bài tập PDF.
 * Quan hệ khóa ngoại: thuộc 1 `assignment` (`assignment_id`) và 1 học viên `user` (`student_id`).
 * Khi học viên nộp lại bài, tệp PDF cũ trên Cloudinary sẽ được dọn và cập nhật sang bản mới.
 */
@Entity
@Table(name = "assignment_submission")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class AssignmentSubmission extends BaseCreatedUpdatedEntity {
    // Bài tập được nộp
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignment_id", nullable = false)
    private Assignment assignment;

    // Học viên nộp bài
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private User student;

    // URL nội bộ/private của tệp bài nộp trên storage (chỉ phục vụ qua link ký ở backend, không trả thẳng ra API)
    @Column(name = "file_url", nullable = false, length = 1000)
    private String fileUrl;

    // Public ID của tệp PDF trên Cloudinary để tạo signed URL xem trước/tải về và xóa khi nộp lại hoặc xóa bài tập
    @Column(name = "cloudinary_public_id", length = 512)
    private String cloudinaryPublicId;

    // Định dạng tệp (mặc định pdf)
    @Column(name = "file_format", length = 20)
    private String fileFormat;

    // Tên tệp gốc đã sanitize để hiển thị cho học viên và giáo viên
    @Column(name = "original_file_name", length = 180)
    private String originalFileName;

    // MIME type do server xác nhận sau khi kiểm tra magic bytes PDF (application/pdf)
    @Column(name = "content_type", length = 100)
    private String contentType;

    // Dung lượng tệp tính theo byte
    @Column(name = "size_bytes")
    private Long sizeBytes;

    // Ghi chú đính kèm của học viên khi nộp bài
    @Column(name = "student_note", columnDefinition = "TEXT")
    private String studentNote;

    // Bản chụp deadline của bài tập tại thời điểm nộp để đối soát nếu giáo viên gia hạn sau đó
    @Column(name = "deadline_snapshot")
    private LocalDateTime deadlineSnapshot;

    // Cờ đánh dấu bài nộp trễ so với deadline tại thời điểm server nhận bài
    @Builder.Default
    @Column(name = "is_late", nullable = false)
    private Boolean late = false;

    // Điểm số giáo viên chấm cho bài nộp PDF (0–990, có thể để trống nếu chỉ nhận xét)
    @Column(name = "score")
    private Integer score;

    // Nhận xét của giáo viên dành cho bài nộp của học viên
    @Column(name = "teacher_comment", columnDefinition = "TEXT")
    private String teacherComment;
}
