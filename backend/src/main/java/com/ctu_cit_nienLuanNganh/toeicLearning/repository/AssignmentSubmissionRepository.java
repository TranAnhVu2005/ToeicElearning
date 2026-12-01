package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.AssignmentSubmission;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;

import java.util.List;

/**
 * Truy vấn dữ liệu lượt nộp bài tập (AssignmentSubmission) của học viên trong lớp học.
 * Dùng khi giáo viên xem danh sách bài nộp hoặc học viên xem lịch sử nộp của bản thân theo từng assignment.
 */
public interface AssignmentSubmissionRepository extends BaseRepository<AssignmentSubmission, String> {
    List<AssignmentSubmission> findByAssignment_IdOrderByCreatedAtDesc(String assignmentId);
    List<AssignmentSubmission> findByAssignment_IdAndStudent_IdOrderByCreatedAtDesc(String assignmentId, String studentId);
}
