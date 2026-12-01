package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Notification;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;

/**
 * Truy vấn hộp thông báo cá nhân của người dùng (lọc chưa đọc/theo nhóm loại thông báo, đếm badge và thao tác hàng loạt).
 */
public interface UserNotificationRepository extends BaseRepository<Notification, String> {
    Page<Notification> findByUser_Id(String userId, Pageable pageable);
    Page<Notification> findByUser_IdAndIsReadFalse(String userId, Pageable pageable);
    Page<Notification> findByUser_IdAndTypeIn(String userId, Collection<String> types, Pageable pageable);
    Page<Notification> findByUser_IdAndIsReadFalseAndTypeIn(String userId, Collection<String> types, Pageable pageable);
    Optional<Notification> findByIdAndUser_Id(String id, String userId);
    long countByUser_Id(String userId);
    long countByUser_IdAndIsReadFalse(String userId);

    // Đánh dấu tất cả thông báo chưa đọc của user thành đã đọc;
    // bật flush/clearAutomatically để EntityManager đồng bộ ngay trạng thái mới nếu còn truy vấn tiếp trong cùng transaction.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Notification n set n.isRead = true where n.user.id = :userId and n.isRead = false")
    int markAllReadByUserId(@Param("userId") String userId);

    // Xóa một thông báo theo id kèm điều kiện userId để chặn xóa chéo thông báo của người khác.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Notification n where n.id = :id and n.user.id = :userId")
    int deleteByIdAndUserId(@Param("id") String id, @Param("userId") String userId);

    // Dọn toàn bộ thông báo đã đọc của user hiện tại.
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from Notification n where n.user.id = :userId and n.isRead = true")
    int deleteReadByUserId(@Param("userId") String userId);
}
