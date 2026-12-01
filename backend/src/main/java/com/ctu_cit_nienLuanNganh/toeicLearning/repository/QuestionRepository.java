package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Question;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;

/**
 * Truy vấn CRUD cho bảng câu hỏi đơn lẻ (Question) thuộc về ContextQuestion.
 * Phần lớn truy vấn theo đề/Part đi qua ContextQuestionRepository hoặc UserAnswerRepository.
 */
public interface QuestionRepository extends BaseRepository<Question, String> {
}
