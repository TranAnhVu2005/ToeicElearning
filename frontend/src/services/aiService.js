/*
 * Service giao tiếp với Trợ lý AI Nuna (/api/ai/**) và phát sự kiện đồng bộ ngữ cảnh UI.
 * AiAssistantWidget gọi các hàm này cho chat văn bản, hỏi bằng giọng nói và phát âm TTS;
 * các trang kết quả thi (TestResultPage) dùng helper event để mở nhanh widget kèm câu hỏi đang xem.
 */
import apiClient from '../api/apiClient';

export const aiService = {
  /**
   * POST /api/ai/chat — gửi câu hỏi văn bản kèm ngữ cảnh bài làm hiện tại (nếu có)
   * @param {Object} payload
   * @param {string} payload.message
   * @param {string} [payload.resultId]
   * @param {string} [payload.questionId]
   * @param {number} [payload.questionNumber]
   * @param {string} [payload.pageContext]
   * @param {Array<{role: string, content: string}>} [payload.history]
   */
  chat: async (payload) => {
    const response = await apiClient.post('/ai/chat', payload);
    return response.data; // ApiResponse<AiChatResponseDTO>
  },

  /**
   * POST /api/ai/voice-chat (multipart/form-data, yêu cầu đăng nhập)
   * Gửi file ghi âm giọng nói (.wav/.webm) cùng ngữ cảnh bài thi, lịch sử hội thoại
   * và transcript tạm từ trình duyệt (nếu Web Speech API nhận diện được) để backend xử lý.
   * @param {Object} payload
   * @param {Blob} payload.audioBlob
   * @param {string} [payload.fileName]
   * @param {string} [payload.resultId]
   * @param {string} [payload.questionId]
   * @param {number} [payload.questionNumber]
   * @param {string} [payload.pageContext]
   * @param {Array<{role: string, content: string}>} [payload.history]
   * @param {'vi'|'en'|'auto'} [payload.languageHint]
   */
  voiceChat: async ({
    audioBlob,
    fileName = 'voice-question.wav',
    resultId,
    questionId,
    questionNumber,
    pageContext,
    history,
    languageHint = 'auto',
    clientTranscript = '',
  }) => {
    const formData = new FormData();
    formData.append('audio', audioBlob, fileName);
    if (resultId) formData.append('resultId', String(resultId));
    if (questionId) formData.append('questionId', String(questionId));
    if (questionNumber !== undefined && questionNumber !== null) {
      formData.append('questionNumber', String(questionNumber));
    }
    if (pageContext) formData.append('pageContext', String(pageContext));
    if (Array.isArray(history) && history.length > 0) {
      formData.append('historyJson', JSON.stringify(history));
    }
    if (languageHint) {
      formData.append('languageHint', String(languageHint));
    }
    if (clientTranscript && String(clientTranscript).trim()) {
      formData.append('clientTranscript', String(clientTranscript).trim());
    }

    // Tăng timeout lên 35s vì voice-chat cần backend giải mã audio + gọi model AI
    const response = await apiClient.post('/ai/voice-chat', formData, {
      timeout: 35000,
    });
    return response.data; // ApiResponse<AiChatResponseDTO>
  },

  /**
   * POST /api/ai/tts -> trả về Blob audio/mpeg để phát giọng đọc câu trả lời của Nuna
   * @param {Object} payload
   * @param {string} payload.text
   * @param {'vi'|'en'} [payload.lang]
   */
  synthesizeSpeech: async ({ text, lang = 'vi' }) => {
    const response = await apiClient.post(
      '/ai/tts',
      { text, lang },
      {
        responseType: 'blob',
        timeout: 15000,
      }
    );
    return response.data;
  },
};

// Phát CustomEvent để bất kỳ trang nào (ví dụ TestResultPage) mở popup Nuna kèm câu hỏi đang xem mà không cần truyền props qua nhiều tầng
export const openAiAssistant = (detail = {}) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('toeic:open-ai-assistant', { detail }));
  }
};

// Đồng bộ kết quả bài thi đang xem sang AiAssistantWidget để Nuna nắm đúng resultId/câu sai hiện tại
export const syncAiExamResultContext = (result = null) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('toeic:sync-ai-exam-result', { detail: { result } }));
  }
};
