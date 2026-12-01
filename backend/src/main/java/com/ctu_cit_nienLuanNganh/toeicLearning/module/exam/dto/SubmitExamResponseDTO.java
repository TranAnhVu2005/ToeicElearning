package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import lombok.Getter;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.time.LocalDateTime;

/**
 * Kết quả tóm tắt trả về ngay sau khi người dùng nộp bài (POST /api/exam/submit).
 * Nếu là replay từ cùng submissionKey, backend trả lại đúng DTO của lần nộp đã lưu trước đó.
 */
@Getter
@Setter
@SuperBuilder
public class SubmitExamResponseDTO{
    private String testResultId;
    private String testId;
    private String testTitle;
    private String partId;       // Có giá trị khi luyện đúng 1 Part; null nếu làm Full Test hoặc nhiều Part
    private String partName;

    private Integer listeningScore; // Điểm quy đổi 5–495 (Full Test 200 câu) hoặc số câu đúng Listening
    private Integer readingScore;   // Điểm quy đổi 5–495 (Full Test 200 câu) hoặc số câu đúng Reading
    private Integer totalScore;     // Tổng 10–990 nếu Full Test 200 câu, ngược lại là tổng số câu đúng
    private String scoreType;       // ESTIMATED_SCALED (Full Test 200 câu) hoặc RAW_CORRECT_COUNT (luyện tập)

    private Integer correctCount;
    private Integer totalCount;
    private Integer totalTime;      // Thời gian làm bài tính bằng giây theo đồng hồ server
    private LocalDateTime createdAt; // Thời điểm hoàn thành bài thi lưu trong DB

    // Chuỗi ngày học liên tiếp cập nhật sau khi nộp bài
    private Integer currentStreak;
    private Integer highestStreak;
}
