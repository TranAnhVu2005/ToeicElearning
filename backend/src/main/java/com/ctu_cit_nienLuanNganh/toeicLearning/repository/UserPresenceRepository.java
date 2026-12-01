package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.UserPresence;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

/**
 * Truy vấn trạng thái hoạt động trực tuyến gần nhất của người dùng (UserPresence).
 * Được filter/interceptor cập nhật định kỳ để Admin theo dõi số người đang hoạt động.
 */
public interface UserPresenceRepository extends BaseRepository<UserPresence, String> {
    // Upsert thời điểm hoạt động gần nhất của user bằng ON DUPLICATE KEY UPDATE (native MySQL/MariaDB):
    // chỉ ghi đè last_seen_at khi mốc cũ đã quá refreshBefore nhằm giảm tần suất ghi DB trên mỗi request.
    @Modifying
    @Query(value = "INSERT INTO user_presence (user_id, last_seen_at) VALUES (:userId, :now) " +
            "ON DUPLICATE KEY UPDATE last_seen_at = CASE " +
            "WHEN last_seen_at < :refreshBefore THEN :now ELSE last_seen_at END", nativeQuery = true)
    int touchPresence(@Param("userId") String userId,
                      @Param("now") LocalDateTime now,
                      @Param("refreshBefore") LocalDateTime refreshBefore);

    // Đếm số tài khoản chưa bị khóa có hoạt động sau mốc cutoff cho thẻ chỉ số active users trên dashboard Admin.
    @Query(value = "SELECT COUNT(*) FROM user_presence p " +
            "JOIN `user` u ON u.id = p.user_id " +
            "WHERE p.last_seen_at > :cutoff AND COALESCE(u.is_locked, FALSE) = FALSE", nativeQuery = true)
    long countActiveUsers(@Param("cutoff") LocalDateTime cutoff);
}
