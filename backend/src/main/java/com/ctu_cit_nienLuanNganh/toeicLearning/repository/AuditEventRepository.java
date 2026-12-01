package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.AuditEvent;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Truy vấn nhật ký sự kiện bảo mật và thao tác hệ thống (AuditEvent).
 * Phục vụ màn hình audit log và thống kê lượt đăng nhập cho Admin.
 */
public interface AuditEventRepository extends BaseRepository<AuditEvent, String> {
    Page<AuditEvent> findAllByOrderByOccurredAtUtcDesc(Pageable pageable);

    // Lấy thời điểm và actorUserId của các lượt đăng nhập thành công trong khoảng [fromUtc, toUtc)
    // để tổng hợp biểu đồ DAU / tần suất đăng nhập theo ngày trên dashboard Admin.
    @Query("SELECT a.occurredAtUtc, a.actorUserId FROM AuditEvent a " +
            "WHERE a.action = 'LOGIN_SUCCEEDED' " +
            "AND a.occurredAtUtc >= :fromUtc AND a.occurredAtUtc < :toUtc")
    List<Object[]> findSuccessfulLoginsBetween(@Param("fromUtc") LocalDateTime fromUtc,
                                               @Param("toUtc") LocalDateTime toUtc);
}
