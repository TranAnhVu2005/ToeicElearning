package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.TestComment;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

/**
 * Truy vấn bình luận của học viên dưới trang chi tiết đề thi (TestComment).
 */
public interface TestCommentRepository extends BaseRepository<TestComment, String> {

    // Lấy danh sách bình luận mới nhất của một đề kèm sẵn user và role (JOIN FETCH) để hiển thị tên/nhãn vai trò mà không phát sinh N+1 query.
    @Query("SELECT c FROM TestComment c JOIN FETCH c.user u LEFT JOIN FETCH u.role WHERE c.test.id = :testId ORDER BY c.createdAt DESC")
    List<TestComment> findByTestIdWithUser(@Param("testId") String testId);

    long countByTestId(String testId);
}
