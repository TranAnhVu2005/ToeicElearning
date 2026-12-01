package com.ctu_cit_nienLuanNganh.toeicLearning.module.ai.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

/**
 * Dữ liệu đầu vào khi frontend gọi POST /api/ai/chat.
 */
@Getter
@Setter
public class AiChatRequest {

    // Nội dung câu hỏi hiện tại của người dùng (bắt buộc không rỗng).
    @NotBlank(message = "Nội dung câu hỏi không được để trống")
    private String message;

    // ID kết quả bài thi khi người dùng đang mở trang xem lại bài (/results/:resultId).
    private String resultId;

    // ID câu hỏi cụ thể người dùng đang chọn trên thanh ngữ cảnh của widget chat.
    private String questionId;

    // Số thứ tự câu hỏi (1-200) dùng dự phòng khi không truyền questionId.
    private Integer questionNumber;

    // Route hiện tại trên SPA (ví dụ /courses, /results/123) để Nuna nắm ngữ cảnh màn hình.
    private String pageContext;

    // Các lượt trao đổi gần nhất (server sẽ lấy tối đa 6 tin gần nhất nạp vào prompt).
    private List<HistoryMessage> history;

    /**
     * Một lượt tin nhắn cũ trong lịch sử hội thoại giữa người học và Nuna.
     */
    @Getter
    @Setter
    public static class HistoryMessage {
        // Vai trò người gửi: "user" hoặc "assistant"/"model".
        private String role;
        private String content;
    }
}
