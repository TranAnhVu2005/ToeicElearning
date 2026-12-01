package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.PageParams;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.PageResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.AdminResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.request.LockUserRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.service.AdminService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.service.PaymentAdminService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.service.AdminMetricsService;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.service.AuditEventService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.AuditEventResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.PaymentTransactionResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.ActivityMetricsPointResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.AdminOverviewMetricsResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.DailyTestMetricsResponse;
import org.springframework.format.annotation.DateTimeFormat;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;


/**
 * Controller quản trị hệ thống dưới prefix /api/admin (toàn bộ endpoint bắt buộc ROLE_ADMIN).
 * Gom 4 nhóm API chính cho trang Admin: quản lý tài khoản người dùng, tra cứu giao dịch PayOS,
 * thống kê dashboard (metrics) và xem nhật ký kiểm toán (audit events).
 */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private final AdminService adminService;
    private final PaymentAdminService paymentAdminService;
    private final AdminMetricsService adminMetricsService;
    private final AuditEventService auditEventService;

    // Lấy danh sách user phân trang + tìm kiếm theo keyword cho trang Quản lý người dùng
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<PageResponse<AdminResponseDTO>>> getAllUsers(@ModelAttribute PageParams pageParams)
    {
        PageResponse<AdminResponseDTO> response = adminService.getAllUsers(pageParams);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // Khóa hoặc mở khóa tài khoản user; truyền currentUser để chặn admin tự khóa chính mình và ghi audit log
    @PatchMapping("/changestatus")
    public ResponseEntity<ApiResponse<AdminResponseDTO>> changeStatusUser(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody LockUserRequest request)
    {
        AdminResponseDTO adRes = adminService.lockUser(currentUser, request);
        return ResponseEntity.ok(ApiResponse.success(request.getIsLocked() ? "Khóa tài khoản thành công" : "Mở khóa tài khoản thành công", adRes));
    }

    // Tìm kiếm & lọc danh sách giao dịch thanh toán PayOS theo trạng thái, loại sản phẩm, khoảng ngày và từ khóa
    @GetMapping("/payments")
    public ResponseEntity<ApiResponse<PageResponse<PaymentTransactionResponseDTO>>> searchPayments(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime toDate,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String productType,
            @RequestParam(defaultValue = "1") int numberPage,
            @RequestParam(defaultValue = "10") int sizeOfPage,
            @RequestParam(defaultValue = "paymentDate") String sortBy,
            @RequestParam(defaultValue = "DESC") String direction) {
        return ResponseEntity.ok(ApiResponse.success(paymentAdminService.search(status, fromDate, toDate,
                keyword, productType, numberPage, sizeOfPage, sortBy, direction)));
    }

    // Xem chi tiết một giao dịch thanh toán theo id
    @GetMapping("/payments/{paymentId}")
    public ResponseEntity<ApiResponse<PaymentTransactionResponseDTO>> getPaymentDetails(
            @PathVariable String paymentId) {
        return ResponseEntity.ok(ApiResponse.success(paymentAdminService.getDetails(paymentId)));
    }

    // Thống kê tổng quan trên Admin Dashboard: user đang online (5 phút), lượt làm bài & đăng nhập hôm nay/tháng này
    @GetMapping("/metrics/overview")
    public ResponseEntity<ApiResponse<AdminOverviewMetricsResponse>> getMetricsOverview() {
        return ResponseEntity.ok(ApiResponse.success(adminMetricsService.overview()));
    }

    // Chuỗi số liệu làm bài theo từng ngày trong khoảng [from, to] (tối đa 367 ngày, có lấp đầy ngày 0)
    @GetMapping("/metrics/tests")
    public ResponseEntity<ApiResponse<List<DailyTestMetricsResponse>>> getDailyTestMetrics(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(ApiResponse.success(adminMetricsService.dailyTests(from, to)));
    }

    // Chuỗi số liệu hoạt động (login + làm bài) theo từng ngày trong khoảng [from, to]
    @GetMapping("/metrics/activity")
    public ResponseEntity<ApiResponse<List<ActivityMetricsPointResponse>>> getDailyActivityMetrics(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return ResponseEntity.ok(ApiResponse.success(adminMetricsService.dailyActivity(from, to)));
    }

    // Chuỗi số liệu hoạt động gộp theo từng tháng (mặc định 6 tháng gần nhất, tối đa 24 tháng)
    @GetMapping("/metrics/activity/monthly")
    public ResponseEntity<ApiResponse<List<ActivityMetricsPointResponse>>> getMonthlyActivityMetrics(
            @RequestParam(defaultValue = "6") int months) {
        return ResponseEntity.ok(ApiResponse.success(adminMetricsService.monthlyActivity(months)));
    }

    // Xem nhật ký các sự kiện bảo mật/quản trị gần đây (đăng nhập, đổi mật khẩu, khóa user...)
    @GetMapping("/audit-events")
    public ResponseEntity<ApiResponse<PageResponse<AuditEventResponse>>> getAuditEvents(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "25") int size) {
        return ResponseEntity.ok(ApiResponse.success(auditEventService.list(page, size)));
    }



}
