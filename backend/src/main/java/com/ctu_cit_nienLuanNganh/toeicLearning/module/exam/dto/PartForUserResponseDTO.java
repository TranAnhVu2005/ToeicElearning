package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.BaseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiViews;
import com.fasterxml.jackson.annotation.JsonView;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.ContextQuestion;
import lombok.Getter;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.util.List;

/**
 * Dữ liệu một Part cụ thể trả về từ GET /api/exam/{testID}/parts/{partID}.
 * Dùng @JsonView(ApiViews.ExamDetail.class) ở controller để chỉ serialize nội dung đề thi, ẩn correctAnswer khi đang làm bài.
 */
@Getter
@Setter
@SuperBuilder
public class PartForUserResponseDTO extends BaseDTO {
    @JsonView(ApiViews.Public.class)
    private String nameTest;
    @JsonView(ApiViews.Public.class)
    private String namePart;
    @JsonView(ApiViews.ExamDetail.class)
    private List<ContextQuestion> contextQuestionList;
}
