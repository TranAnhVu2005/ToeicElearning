package com.ctu_cit_nienLuanNganh.toeicLearning.module.user.service;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.UserPresenceRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Service ghi nhận trạng thái trực tuyến của người dùng khi frontend ping POST /api/user/presence.
 * Dữ liệu được lưu vào bảng user_presence để AdminMetricsService đếm số người đang online trong cửa sổ 5 phút.
 */
@Service
@RequiredArgsConstructor
public class UserPresenceService {
    private final UserPresenceRepository presenceRepository;

    @Value("${app.reporting.time-zone:Asia/Ho_Chi_Minh}")
    private String reportingTimeZone;

    // Ghi tối đa 1 heartbeat mỗi phút cho mỗi user (nhờ điều kiện minAllowed ở touchPresence),
    // tránh ghi DB liên tục nếu người dùng mở nhiều tab cùng lúc
    @Transactional
    public void heartbeat(User user) {
        LocalDateTime now = LocalDateTime.now(ZoneId.of(reportingTimeZone));
        presenceRepository.touchPresence(user.getId(), now, now.minusMinutes(1));
    }
}
