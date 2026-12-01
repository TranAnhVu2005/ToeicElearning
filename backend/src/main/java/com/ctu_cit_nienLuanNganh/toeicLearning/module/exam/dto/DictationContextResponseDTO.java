package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import lombok.Builder;
import lombok.Value;

/**
 * Thông tin một cụm Listening (Part 1–4) dùng cho màn hình luyện nghe chép chính tả.
 * Chỉ giữ audio, ảnh, đoạn gợi ý, transcript và bản dịch; cố ý không kèm câu hỏi hay đáp án đúng.
 */
@Value
@Builder
public class DictationContextResponseDTO {
    String id;
    String audioUrl;     // URL audio (đã ký hạn nếu là media private trên Cloudinary)
    String imageUrl;     // URL ảnh minh họa (chủ yếu ở Part 1 hoặc Part 3/4 có bảng biểu)
    String paragraph;
    String transcript;   // Lời thoại gốc để client so sánh theo từng vế câu
    String translation;  // Bản dịch tiếng Việt hỗ trợ đối chiếu sau khi kiểm tra
    Integer orderIndex;  // Số câu đầu của cụm trong đề để sắp xếp thứ tự luyện nghe
    Integer partNumber;  // Thuộc Part 1, 2, 3 hay 4
}
