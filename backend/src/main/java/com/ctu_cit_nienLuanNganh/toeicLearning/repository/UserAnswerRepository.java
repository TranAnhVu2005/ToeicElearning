package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.UserAnswer;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/**
 * Truy vấn từng đáp án người dùng đã chọn trong một lần làm bài (UserAnswer).
 * Dùng khi xem lại bài thi (review) hoặc kiểm tra câu hỏi đã có người làm chưa trước khi cho phép sửa/xóa đề.
 */
public interface UserAnswerRepository extends BaseRepository<UserAnswer, String> {
    boolean existsByQuestionContextQuestionId(String contextQuestionId);
    boolean existsByQuestion_Id(String questionId);

    // Lấy toàn bộ chi tiết đáp án của một TestResult kèm sẵn Question và ContextQuestion (JOIN FETCH)
    // và sắp xếp tăng dần theo số thứ tự câu hỏi để dựng lại trang xem lại bài thi mà không bị N+1 query.
    @Query("SELECT ua FROM UserAnswer ua JOIN FETCH ua.question q JOIN FETCH q.contextQuestion cq WHERE ua.testResult.id = :resultId ORDER BY q.questionNumber ASC")
    List<UserAnswer> findByTestResultIdWithDetails(@Param("resultId") String resultId);
}
