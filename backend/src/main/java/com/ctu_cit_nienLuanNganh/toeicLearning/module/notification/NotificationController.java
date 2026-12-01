package com.ctu_cit_nienLuanNganh.toeicLearning.module.notification;


import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.PageResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.notification.dto.NotificationResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.notification.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

/**
 * Controller quản lý hộp thư thông báo in-app của người dùng đang đăng nhập (/api/notifications).
 * Mọi thao tác đều giới hạn theo currentUser để người dùng chỉ xem/sửa/xóa thông báo của chính mình.
 */
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notificationService;

    /** Lấy danh sách thông báo phân trang, hỗ trợ lọc chưa đọc (unreadOnly) và theo nhóm danh mục (category). */
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<PageResponse<NotificationResponse>>> getMine(
            @AuthenticationPrincipal User currentUser,
            @RequestParam(defaultValue = "false") boolean unreadOnly,
            @RequestParam(defaultValue = "ALL") String category,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ResponseEntity.ok(ApiResponse.success(
                notificationService.getMine(currentUser, unreadOnly, category, page, size)));
    }

    /** Trả số lượng thông báo chưa đọc và tổng thông báo để hiển thị badge trên thanh điều hướng. */
    @GetMapping("/me/unread-count")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getUnreadCount(
            @AuthenticationPrincipal User currentUser) {
        long unreadCount = notificationService.countUnread(currentUser);
        long totalCount = notificationService.countTotal(currentUser);
        return ResponseEntity.ok(ApiResponse.success(Map.of(
                "unreadCount", unreadCount,
                "totalCount", totalCount)));
    }

    /** Đánh dấu một thông báo cụ thể của người dùng là đã đọc. */
    @PatchMapping("/{notificationId}/read")
    public ResponseEntity<ApiResponse<Void>> markRead(
            @AuthenticationPrincipal User currentUser, @PathVariable String notificationId) {
        notificationService.markRead(currentUser, notificationId);
        return ResponseEntity.ok(ApiResponse.success("Đã đánh dấu thông báo đã đọc"));
    }

    /** Đánh dấu toàn bộ thông báo chưa đọc thành đã đọc và trả về số lượng đã cập nhật. */
    @PatchMapping("/read-all")
    public ResponseEntity<ApiResponse<Map<String, Integer>>> markAllRead(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã đánh dấu tất cả là đã đọc",
                Map.of("updatedCount", notificationService.markAllRead(currentUser))));
    }

    /** Xóa một thông báo khỏi hộp thư của người dùng hiện tại. */
    @DeleteMapping("/{notificationId}")
    public ResponseEntity<ApiResponse<Void>> deleteNotification(
            @AuthenticationPrincipal User currentUser, @PathVariable String notificationId) {
        notificationService.deleteNotification(currentUser, notificationId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa thông báo"));
    }

    /** Xóa hàng loạt toàn bộ thông báo đã đọc của người dùng để dọn hộp thư. */
    @DeleteMapping("/read")
    public ResponseEntity<ApiResponse<Map<String, Integer>>> deleteReadNotifications(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã xóa các thông báo đã đọc",
                Map.of("deletedCount", notificationService.deleteReadNotifications(currentUser))));
    }
}
