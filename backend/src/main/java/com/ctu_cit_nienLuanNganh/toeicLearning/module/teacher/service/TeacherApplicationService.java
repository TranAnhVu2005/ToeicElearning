package com.ctu_cit_nienLuanNganh.toeicLearning.module.teacher.service;


import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TeacherApplicationStatus;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.service.AuditEventService;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Notification;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.PaymentTransaction;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Role;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.TeacherApplication;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.payment.dto.CheckoutResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.payment.service.PayosGatewayService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.payment.service.PayosPaymentService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.teacher.dto.TeacherApplicationResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.teacher.request.TeacherApplicationRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.NotificationRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.PaymentTransactionRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.RoleRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.TeacherApplicationRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.UserRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;

/**
 * Service quản lý toàn bộ vòng đời hồ sơ đăng ký giáo viên (TeacherApplication),
 * nối giữa TeacherApplicationController (người dùng nộp đơn) và AdminController (Admin duyệt).
 * Quy trình tách làm 2 bước:
 * 1) Người dùng nộp đơn + thanh toán phí xét duyệt (mặc định 2.000đ) -> PayOS xác nhận mới chuyển sang PENDING_REVIEW.
 * 2) Admin xem xét và bấm duyệt (APPROVED) thì mới chính thức nâng role lên ROLE_TEACHER.
 */
@Service
@RequiredArgsConstructor
public class TeacherApplicationService {
    private static final String PRODUCT_TYPE = "TEACHER_APPLICATION";
    private static final ZoneId REPORTING_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final TeacherApplicationRepository applicationRepository;
    private final PaymentTransactionRepository paymentRepository;
    private final NotificationRepository notificationRepository;
    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final PayosGatewayService payosGatewayService;
    private final PayosPaymentService payosPaymentService;
    private final AuditEventService auditEventService;

    /**
     * Nộp hồ sơ giáo viên và tạo link thanh toán PayOS:
     * - Khóa dòng User để đảm bảo chỉ tài khoản đang là ROLE_USER mới được nộp và không bị 2 request song song tạo trùng đơn.
     * - Nếu đã có hồ sơ PENDING_REVIEW hoặc APPROVED thì chặn (TEACHER_APPLICATION_CONFLICT).
     * - Nếu đang có hồ sơ PENDING_PAYMENT (ví dụ link QR cũ hết hạn 15 phút): đồng bộ PayOS trước phòng trường hợp
     *   khách vừa trả tiền; nếu chưa trả thì tái sử dụng chính bản ghi PaymentTransaction cũ và cấp payosOrderCode mới
     *   để tránh vi phạm ràng buộc unique (uk_payment_transaction_teacher_application) trong DB.
     */
    @Transactional
    public CheckoutResponse apply(User user, TeacherApplicationRequest request, String remoteAddress) {
        User applicant = userRepository.findByIdWithRoleForUpdate(user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        String roleName = applicant.getRole() == null ? "" : applicant.getRole().getRoleName();
        if (!"ROLE_USER".equals(roleName)) throw new AppException(ErrorCode.TEACHER_APPLICATION_CONFLICT);
        long fee = payosGatewayService.configuredTeacherFee();
        if (fee < 1 || fee > 99_999_999 || !payosGatewayService.isConfigured()) {
            throw new AppException(ErrorCode.PAYMENT_NOT_CONFIGURED);
        }

        TeacherApplication application = applicationRepository.findTopByUser_IdOrderByCreatedAtDesc(applicant.getId())
                .orElse(null);
        if (application != null && application.getStatus() == TeacherApplicationStatus.PENDING_REVIEW) {
            throw new AppException(ErrorCode.TEACHER_APPLICATION_CONFLICT);
        }
        if (application != null && application.getStatus() == TeacherApplicationStatus.APPROVED) {
            throw new AppException(ErrorCode.TEACHER_APPLICATION_CONFLICT);
        }

        PaymentTransaction payment = null;
        if (application != null && application.getStatus() == TeacherApplicationStatus.PENDING_PAYMENT) {
            Optional<PaymentTransaction> latest = paymentRepository
                    .findTopByTeacherApplication_IdOrderByPaymentDateDesc(application.getId());
            if (latest.isPresent()) {
                PaymentTransaction previous = latest.get();
                payosPaymentService.syncPendingPaymentIfPossible(previous);
                if ("SUCCESS".equals(previous.getStatus())) {
                    throw new AppException(ErrorCode.TEACHER_APPLICATION_CONFLICT);
                }
                payment = previous;
                payment.setAmount(BigDecimal.valueOf(fee));
                payment.setPayosOrderCode(payosGatewayService.newOrderCode());
                payment.setProductType(PRODUCT_TYPE);
                payment.setProductNameSnapshot("Đăng ký giáo viên TOEIC");
                payment.setStatus("PENDING");
                payment.setPaymentDate(LocalDateTime.now(REPORTING_ZONE));
                payment.setPayosCode(null);
                payment.setPayosStatus(null);
                payment.setPayosReference(null);
                payment.setPaidAt(null);
            }
            if (request.getStatement() != null && !request.getStatement().isBlank()) {
                application.setStatement(request.getStatement().trim());
                applicationRepository.save(application);
            }
        } else {
            application = applicationRepository.save(TeacherApplication.builder()
                    .user(applicant)
                    .statement(normalizeStatement(request.getStatement()))
                    .status(TeacherApplicationStatus.PENDING_PAYMENT)
                    .build());
        }

        if (payment == null) {
            payment = PaymentTransaction.builder()
                    .user(applicant)
                    .amount(BigDecimal.valueOf(fee))
                    .payosOrderCode(payosGatewayService.newOrderCode())
                    .productType(PRODUCT_TYPE)
                    .productNameSnapshot("Đăng ký giáo viên TOEIC")
                    .teacherApplication(application)
                    .status("PENDING")
                    .build();
        }
        payment = paymentRepository.saveAndFlush(payment);
        return checkoutResponse(application, payment, remoteAddress);
    }

    /** Lấy hồ sơ đăng ký giáo viên mới nhất của user, kèm đồng bộ trạng thái PayOS nếu giao dịch vẫn đang PENDING. */
    @Transactional
    public Optional<TeacherApplicationResponse> getMine(User user) {
        return applicationRepository.findTopByUser_IdOrderByCreatedAtDesc(user.getId())
                .map(application -> {
                    paymentRepository.findTopByTeacherApplication_IdOrderByPaymentDateDesc(application.getId())
                            .ifPresent(payosPaymentService::syncPendingPaymentIfPossible);
                    return toResponse(application);
                });
    }

    /** Liệt kê danh sách hồ sơ giáo viên cho Admin (hỗ trợ lọc theo status). */
    @Transactional
    public Page<TeacherApplicationResponse> list(TeacherApplicationStatus status, int page, int size) {
        if (page < 1 || size < 1 || size > 100) throw new AppException(ErrorCode.VALIDATION_ERROR);
        PageRequest pageable = PageRequest.of(page - 1, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<TeacherApplication> applications = status == null
                ? applicationRepository.findAllByOrderByCreatedAtDesc(pageable)
                : applicationRepository.findByStatus(status, pageable);
        return applications.map(this::toResponse);
    }

    /**
     * Admin xét duyệt hoặc từ chối hồ sơ giáo viên:
     * - Khóa bi quan hồ sơ (findForUpdate) để tránh 2 Admin duyệt/từ chối cùng lúc.
     * - Bắt buộc hồ sơ đang ở PENDING_REVIEW và giao dịch PayOS tương ứng đã SUCCESS.
     * - Nếu approve = true: khóa dòng User, kiểm tra tài khoản không bị khóa rồi nâng quyền thành ROLE_TEACHER.
     * - Nếu approve = false: bắt buộc nhập lý do từ chối; cuối cùng ghi audit log và gửi thông báo cho ứng viên.
     */
    @Transactional
    public TeacherApplicationResponse review(String applicationId, User admin, boolean approve, String reason) {
        TeacherApplication application = applicationRepository.findForUpdate(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND));
        if (application.getStatus() != TeacherApplicationStatus.PENDING_REVIEW) {
            throw new AppException(ErrorCode.TEACHER_APPLICATION_CONFLICT);
        }
        PaymentTransaction payment = paymentRepository
                .findTopByTeacherApplication_IdOrderByPaymentDateDesc(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.TEACHER_APPLICATION_CONFLICT));
        if (!"SUCCESS".equals(payment.getStatus()) || !PRODUCT_TYPE.equals(payment.getProductType())) {
            throw new AppException(ErrorCode.TEACHER_APPLICATION_CONFLICT);
        }
        if (approve) {
            User applicant = userRepository.findByIdWithRoleForUpdate(application.getUser().getId())
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
            if (Boolean.TRUE.equals(applicant.getIsLocked())) {
                throw new AppException(ErrorCode.USER_ACCOUNT_LOCKED);
            }
            Role teacherRole = roleRepository.findByRoleName("ROLE_TEACHER")
                    .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_FOUND));
            applicant.setRole(teacherRole);
            userRepository.save(applicant);
            application.setUser(applicant);
            application.setStatus(TeacherApplicationStatus.APPROVED);
        } else {
            if (reason == null || reason.isBlank()) throw new AppException(ErrorCode.VALIDATION_ERROR);
            application.setStatus(TeacherApplicationStatus.REJECTED);
            application.setReviewReason(reason.trim());
        }
        application.setReviewedBy(admin);
        application.setReviewedAt(LocalDateTime.now(REPORTING_ZONE));
        applicationRepository.save(application);
        auditEventService.record(admin, approve ? "TEACHER_APPLICATION_APPROVED" : "TEACHER_APPLICATION_REJECTED",
                "TEACHER_APPLICATION", application.getId(), "status=PENDING_REVIEW->" + application.getStatus());
        notificationRepository.save(Notification.builder()
                .user(application.getUser())
                .title(approve ? "Hồ sơ giáo viên đã được duyệt" : "Hồ sơ giáo viên chưa được duyệt")
                .content(approve ? "Tài khoản của bạn đã có quyền giáo viên và có thể tạo lớp học ngay."
                        : "Hồ sơ chưa được duyệt. Lý do: " + application.getReviewReason())
                .type("TEACHER_APPLICATION")
                .link(approve ? "/classrooms" : "/teacher/application")
                .isRead(false)
                .build());
        return toResponse(application);
    }

    private CheckoutResponse checkoutResponse(TeacherApplication application, PaymentTransaction payment,
                                               String remoteAddress) {
        PayosGatewayService.CheckoutLink checkout = payosGatewayService.createCheckout(payment, remoteAddress);
        return CheckoutResponse.builder()
                .applicationId(application.getId())
                .transactionReference(payment.getPayosOrderCode())
                .checkoutUrl(checkout.url())
                .paymentStatus(payment.getStatus())
                .amount(payment.getAmount())
                .expiresAt(checkout.expiresAt())
                .build();
    }

    private TeacherApplicationResponse toResponse(TeacherApplication application) {
        PaymentTransaction payment = paymentRepository
                .findTopByTeacherApplication_IdOrderByPaymentDateDesc(application.getId()).orElse(null);
        User user = application.getUser();
        return TeacherApplicationResponse.builder()
                .id(application.getId())
                .userId(user.getId())
                .userName(user.getUserName())
                .userEmail(user.getUserEmail())
                .statement(application.getStatement())
                .status(application.getStatus())
                .paymentStatus(payment == null ? null : payment.getStatus())
                .transactionReference(payment == null ? null : payment.getPayosOrderCode())
                .amount(payment == null ? BigDecimal.valueOf(payosGatewayService.configuredTeacherFee()) : payment.getAmount())
                .createdAt(application.getCreatedAt())
                .reviewedAt(application.getReviewedAt())
                .reviewerName(application.getReviewedBy() == null ? null : application.getReviewedBy().getUserName())
                .reviewReason(application.getReviewReason())
                .build();
    }

    private String normalizeStatement(String statement) {
        return statement == null || statement.isBlank() ? null : statement.trim();
    }
}
