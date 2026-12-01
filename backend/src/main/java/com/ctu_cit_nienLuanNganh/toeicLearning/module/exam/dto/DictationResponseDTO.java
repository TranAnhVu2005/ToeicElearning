package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import lombok.Builder;
import lombok.Value;

import java.util.List;

/**
 * Gói dữ liệu trả về từ GET /api/exam/{testID}/dictation cho trang DictationTakePage.
 * Gom tên đề và danh sách các cụm Listening Part 1–4 đã được kiểm tra quyền truy cập.
 */
@Value
@Builder
public class DictationResponseDTO {
    String testId;
    String titleTest;
    List<DictationContextResponseDTO> contextQuestions;
}
