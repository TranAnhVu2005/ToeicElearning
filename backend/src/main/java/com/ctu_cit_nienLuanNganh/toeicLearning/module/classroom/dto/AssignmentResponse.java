package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.LatePolicy;
import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;

/**
 * Thông tin bài tập trong lớp trả về cho cả giáo viên và học viên (tab Bài tập trên lớp).
 * Các field tiền tố "my..." chỉ có dữ liệu khi người gọi là học viên để hiển thị tiến độ cá nhân.
 */
@Value
@Builder
public class AssignmentResponse {
    String id;
    String classroomId;
    String title;
    String instructions;
    // Có giá trị nếu bài tập gắn với một Đề thi TOEIC
    String testId;
    String testTitle;
    // Có giá trị nếu bài tập đính kèm một tài liệu PDF
    String materialId;
    String materialTitle;
    String materialFileName;
    Long materialSizeBytes;
    Boolean materialDownloadable;
    LocalDateTime deadline;
    LatePolicy latePolicy;
    Boolean active;
    LocalDateTime createdAt;
    // ID bài làm đề thi gần nhất của học viên hiện tại (nếu bài tập dạng Test)
    String myLatestResultId;
    // ID bài nộp PDF gần nhất của học viên hiện tại (nếu bài tập dạng PDF)
    String myPdfSubmissionId;
    String myPdfSubmissionFileName;
    Long myPdfSubmissionSizeBytes;
    String myPdfSubmissionNote;
    // Trạng thái bài nộp của riêng học viên: NOT_SUBMITTED, MISSING, SUBMITTED, LATE, GRADED
    String mySubmissionStatus;
    Boolean myLatestSubmissionLate;
    LocalDateTime myLatestSubmittedAt;
    Integer myLatestScore;
    Integer myCorrectCount;
    Integer myTotalCount;
    String myTeacherComment;
}
