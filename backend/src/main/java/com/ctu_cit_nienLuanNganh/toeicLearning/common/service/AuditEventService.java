package com.ctu_cit_nienLuanNganh.toeicLearning.common.service;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.PageResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.AuditEvent;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.AuditEventResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.AuditEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

/**
 * Service ghi nhận và truy vấn nhật ký kiểm toán ({@code audit_events}).
 * Được các service nghiệp vụ nhạy cảm (xác thực, khóa tài khoản, duyệt giáo viên, thanh toán, lớp học)
 * gọi để lưu lại dấu vết ai đã làm gì, vào lúc nào và kết quả ra sao cho màn hình Admin theo dõi.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class AuditEventService {
    private final AuditEventRepository repository;

    // Ghi nhận thao tác với kết quả mặc định là SUCCESS
    public void record(User actor, String action, String targetType, String targetId, String details) {
        record(actor, action, targetType, targetId, details, "SUCCESS");
    }

    // Ghi nhận thao tác kèm trạng thái kết quả (SUCCESS / DENIED / FAILED...)
    public void record(User actor, String action, String targetType, String targetId, String details, String outcome) {
        recordActorId(actor == null ? null : actor.getId(), action, targetType, targetId, details, outcome);
    }

    /**
     * Lưu một sự kiện audit theo {@code actorUserId}.
     * Bọc try/catch để lỗi ghi nhật ký phụ không làm hỏng luồng nghiệp vụ chính.
     */
    public void recordActorId(String actorUserId, String action, String targetType, String targetId,
                              String details, String outcome) {
        try {
            repository.save(AuditEvent.builder()
                    .actorUserId(actorUserId)
                    .action(action)
                    .targetType(targetType)
                    .targetId(targetId)
                    .outcome(outcome)
                    .details(details)
                    .build());
        } catch (Exception ex) {
            log.warn("Could not persist audit event action={} targetType={}: {}", action, targetType, ex.getMessage());
        }
    }

    // Ghi nhận riêng sự kiện đăng nhập (cục bộ hoặc Google), không lưu mật khẩu hay email thô vào details
    public void recordAuthentication(String actorUserId, boolean successful, boolean googleLogin) {
        recordActorId(actorUserId, successful ? "LOGIN_SUCCEEDED" : "LOGIN_FAILED", "AUTHENTICATION",
                googleLogin ? "GOOGLE_LOGIN" : "LOCAL_LOGIN",
                "identifier=" + (googleLogin ? "google" : "email-or-phone"), successful ? "SUCCESS" : "DENIED");
    }

    // Trả danh sách nhật ký audit mới nhất theo trang (tối đa 100 dòng/trang) cho Admin
    public PageResponse<AuditEventResponse> list(int page, int size) {
        int safePage = Math.max(1, page);
        int safeSize = Math.max(1, Math.min(size, 100));
        var events = repository.findAllByOrderByOccurredAtUtcDesc(
                PageRequest.of(safePage - 1, safeSize, Sort.by(Sort.Direction.DESC, "occurredAtUtc")));
        return PageResponse.of(events.map(event -> new AuditEventResponse(
                event.getId(), event.getOccurredAtUtc(), event.getActorUserId(), event.getAction(),
                event.getTargetType(), event.getTargetId(), event.getOutcome(), event.getDetails())));
    }
}
