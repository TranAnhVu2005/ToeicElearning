package com.ctu_cit_nienLuanNganh.toeicLearning.module.ai.service;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.ai.dto.AiChatResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.ai.request.AiChatRequest;
import org.springframework.web.multipart.MultipartFile;

/**
 * Hợp đồng nghiệp vụ cho Trợ lý AI Nuna, được gọi từ AiAssistantController
 * và triển khai tại AiAssistantServiceImpl.
 */
public interface AiAssistantService {

    /**
     * Xử lý câu hỏi văn bản theo ngữ cảnh trang/bài thi hiện tại.
     */
    AiChatResponseDTO chat(User currentUser, AiChatRequest request);

    /**
     * Nhận file audio giọng nói, kiểm tra định dạng + quyền xem kết quả thi rồi trả về transcript và câu trả lời.
     */
    AiChatResponseDTO voiceChat(
            User currentUser,
            MultipartFile audioFile,
            String resultId,
            String questionId,
            Integer questionNumber,
            String pageContext,
            String historyJson,
            String languageHint,
            String clientTranscript
    );

    /**
     * Chuyển văn bản trả lời thành dữ liệu audio MP3 phục vụ phát giọng đọc trên trình duyệt.
     */
    byte[] synthesizeSpeech(String text, String languageHint);
}
