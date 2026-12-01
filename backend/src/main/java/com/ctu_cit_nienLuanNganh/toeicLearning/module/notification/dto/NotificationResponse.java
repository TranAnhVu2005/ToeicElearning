package com.ctu_cit_nienLuanNganh.toeicLearning.module.notification.dto;


import lombok.Builder;
import lombok.Value;

import java.time.LocalDateTime;

/**
 * Dữ liệu một thông báo trả về cho trang Thông báo và chuông thông báo trên Header.
 * Giữ song song các cặp tên field (id/notificationId, link/referenceUrl, read/isRead) để tương thích các component frontend.
 */
@Value
@Builder
public class NotificationResponse {
    String id;
    String notificationId;
    String title;
    String content;
    /** Mã loại thông báo chi tiết lưu trong DB (ví dụ: ASSIGNMENT_CREATED, TEST_VIP_PURCHASE). */
    String type;
    /** Nhóm danh mục suy ra từ type (EXAM, CLASSROOM, ASSIGNMENT, PAYMENT, SYSTEM) để lọc theo tab. */
    String category;
    String link;
    String referenceUrl;
    Boolean read;
    Boolean isRead;
    LocalDateTime createdAt;
}
