package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

/**
 * Payload gửi lên PATCH /api/exam/sessions/{sessionId}/answers mỗi lần frontend autosave đáp án nháp.
 */
@Getter
@Setter
public class SaveExamSessionAnswersRequest {
    @Valid
    @Size(max = 200)
    private List<SubmitExamAnswer.SingleAnswerRequest> answers; // Toàn bộ đáp án đang chọn của phiên
}
