package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

/**
 * Đại diện cho một Part (1–7) và các cụm câu hỏi thuộc Part đó trong payload tạo/sửa đề thi.
 */
@Getter
@Setter
public class TestPartRequest {
    private int partNumber; // Số hiệu Part từ 1 đến 7
    private List<ContextQuestionRequest> contextQuestions; // Các cụm câu hỏi trong phần này
}
