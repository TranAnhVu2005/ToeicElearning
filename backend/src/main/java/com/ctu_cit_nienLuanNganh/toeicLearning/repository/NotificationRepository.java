package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Notification;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;

/**
 * Truy vấn CRUD cơ bản cho bảng thông báo (Notification).
 * Các truy vấn lọc/đếm/đánh dấu đã đọc theo từng user nằm ở UserNotificationRepository.
 */
public interface NotificationRepository extends BaseRepository<Notification, String> {
}
