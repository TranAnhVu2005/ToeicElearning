package com.ctu_cit_nienLuanNganh.toeicLearning.common.enums;

/**
 * Bộ lọc nhóm đề thi mà endpoint catalog ({@code /api/exam/list}) hỗ trợ.
 */
public enum TestCatalogCategory {
    // Lấy tất cả đề đang phát hành
    ALL,
    // Chỉ lấy đề thi đầy đủ cả Listening & Reading
    FULL,
    // Chỉ lấy đề hoặc bài luyện tập trung kỹ năng Nghe (Part 1 - 4)
    LISTENING,
    // Chỉ lấy đề hoặc bài luyện tập trung kỹ năng Đọc (Part 5 - 7)
    READING
}
