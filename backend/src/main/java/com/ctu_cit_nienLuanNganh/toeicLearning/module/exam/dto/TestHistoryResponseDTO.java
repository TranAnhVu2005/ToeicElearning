package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Một dòng lịch sử làm bài hiển thị trong trang Hồ sơ cá nhân và lịch sử của từng đề.
 * Được trả về từ GET /api/exam/history để người dùng mở lại trang review (/results/{id}).
 */
@Getter
@Setter
@Builder
public class TestHistoryResponseDTO {
    private String id;
    private String testId;
    private String testTitleId;
    private String partId;
    private String partName;
    private String typePractice; // Nhãn chế độ làm bài: tên Part hoặc "Full Test / nhiều Part"
    private Integer listeningScore;
    private Integer readingScore;
    private Integer totalScore;
    private String scoreType;     // ESTIMATED_SCALED hoặc RAW_CORRECT_COUNT
    private String scoreLabel;    // Nhãn tiếng Việt tương ứng ("Điểm ước tính" hoặc "Số câu đúng")
    private String sourceResultId; // ID kết quả gốc nếu lượt này là "Luyện lại các câu sai"

    private Integer correctCount;
    private Integer totalCount;
    private Integer totalTime;
    private String timeSpentFormatted; // Thời gian làm bài đã định dạng mm:ss hoặc h:mm:ss cho UI
    private LocalDateTime createdAt;
}
