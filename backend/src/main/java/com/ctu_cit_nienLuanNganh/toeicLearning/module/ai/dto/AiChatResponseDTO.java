package com.ctu_cit_nienLuanNganh.toeicLearning.module.ai.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

/**
 * DTO phản hồi từ Trợ lý AI Nuna trả về cho frontend ở cả luồng chat văn bản và voice-chat.
 */
@Getter
@Setter
@Builder
public class AiChatResponseDTO {
    // Nội dung câu trả lời (định dạng Markdown) hiển thị trong bong bóng chat của Nuna.
    private String reply;
    // Lời nói được chép lại từ đoạn audio người dùng gửi lên (chỉ có ở /api/ai/voice-chat).
    private String userTranscript;
    // Chế độ ngữ cảnh server đã xác định: PLATFORM_GUIDE, RESULT_OVERVIEW hoặc QUESTION_REVIEW.
    private String contextMode;
    // Số thứ tự câu hỏi TOEIC (1-200) đang được tập trung giải đáp nếu có.
    private Integer referencedQuestionNumber;
    // Các câu hỏi gợi ý tiếp theo hiển thị dạng chip bấm nhanh dưới khung chat.
    private List<String> suggestedFollowUps;
    // Nguồn sinh phản hồi: GEMINI_AI, SMART_TUTOR, GEMINI_VOICE_AI hoặc SMART_VOICE_TUTOR.
    private String source;
}
