package com.ctu_cit_nienLuanNganh.toeicLearning.common.enums;

/**
 * Trạng thái phát hành của một đề thi ({@code Test}).
 */
public enum TestStatus {
    // Bản nháp: đang soạn hoặc tạm ẩn, chưa hiển thị cho học viên tự do
    DRAFT,
    // Đã xuất bản: sẵn sàng hiển thị trên catalog và cho phép làm bài
    PUBLISHED
}
