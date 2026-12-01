package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;

/**
 * Một dòng dữ liệu trong bảng theo dõi bài nộp của học viên (dùng chung cho cả bài tập Đề thi và bài tập PDF).
 */
@Value
@Builder
public class AssignmentSubmissionResponse {
    String studentId;
    String studentName;
    String studentEmail;
    // Trạng thái suy ra ở server: NOT_SUBMITTED, MISSING, SUBMITTED, LATE hoặc GRADED
    String status;
    Boolean late;
    // ID của TestResult nếu bài tập giao Đề thi TOEIC (null nếu là bài tập PDF)
    String resultId;
    // ID của AssignmentSubmission nếu bài tập giao dạng PDF (null nếu là bài tập Đề thi)
    String pdfSubmissionId;
    String pdfSubmissionFileName;
    Long pdfSubmissionSizeBytes;
    // Ghi chú học viên gửi kèm khi nộp bài PDF
    String studentNote;
    // Điểm bài làm (TestResult.totalScore với đề thi, hoặc điểm 0–990 giáo viên chấm với PDF)
    Integer score;
    Integer correctCount;
    Integer totalCount;
    LocalDateTime submittedAt;
    String teacherComment;
}
