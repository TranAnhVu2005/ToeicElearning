package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import lombok.Builder;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Trạng thái phiên làm bài trả về khi bắt đầu/khôi phục phiên hoặc autosave đáp án.
 * Client dùng serverNow, remainingSeconds và elapsedSeconds để đồng bộ đồng hồ mà không phụ thuộc giờ máy người dùng.
 */
@Getter
@Builder
public class ExamSessionResponse {
    private String sessionId;
    private String testId;
    private String status;                  // ACTIVE, SUBMITTED, CANCELLED hoặc EXPIRED
    private boolean resumed;                // true nếu đang nối lại phiên ACTIVE cũ sau reload/autosave
    private boolean stopwatch;              // true với luyện Part/làm lại câu sai (đếm tiến, không giới hạn 120 phút)
    private boolean timeUp;                 // true khi đã chạm mốc hết giờ tính theo đồng hồ server
    private LocalDateTime startedAt;
    private LocalDateTime expiresAt;        // Hạn giữ nháp (đã cộng grace period hoặc gắn theo deadline bài tập)
    private LocalDateTime serverNow;        // Mốc thời gian hiện tại của server để client tính lệch đồng hồ
    private long remainingSeconds;          // Số giây còn lại nếu đang ở chế độ đếm ngược (stopwatch=false)
    private long elapsedSeconds;            // Số giây đã trôi qua kể từ lúc bắt đầu phiên
    private Map<String, Character> answers; // Map questionId -> đáp án đã lưu nháp (A/B/C/D)
}
