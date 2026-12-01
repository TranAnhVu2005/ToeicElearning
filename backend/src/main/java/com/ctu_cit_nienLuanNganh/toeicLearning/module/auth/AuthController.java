package com.ctu_cit_nienLuanNganh.toeicLearning.module.auth;

import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.dto.AuthResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.request.GoogleLoginRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.request.LoginRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.request.RegisterRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.service.AuthService;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import jakarta.servlet.http.HttpServletRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.service.LoginRateLimitService;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.service.AuditEventService;

/**
 * Controller xử lý xác thực công khai (/api/auth/register, /login, /google) — nằm trong allowlist của SecurityConfig.
 * Chặn brute-force/spam bằng LoginRateLimitService (hash bucket theo IP & định danh), ủy quyền nghiệp vụ
 * cho AuthService và ghi lại sự kiện vào bảng audit_event thông qua AuditEventService.
 */
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;
    private final LoginRateLimitService loginRateLimitService;
    private final AuditEventService auditEventService;

    // Đăng ký tài khoản LOCAL: giới hạn tối đa 10 lần/IP và 5 lần/email trong 15 phút (đếm ngay mỗi lượt gửi)
    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponseDTO>> register(@Valid @RequestBody RegisterRequest request, HttpServletRequest httpRequest)
    {
        String clientIp = httpRequest.getRemoteAddr();
        loginRateLimitService.checkAllowed("register", clientIp, request.getUserEmail(), 10, 5);
        loginRateLimitService.recordAttempt("register", clientIp, request.getUserEmail(), 10, 5);
        AuthResponseDTO response = authService.register(request);
        auditEventService.recordActorId(response.getId(), "ACCOUNT_REGISTERED", "USER", response.getId(),
                "provider=LOCAL", "SUCCESS");
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Đăng ký tài khoản thành công", response));
    }

    // Đăng nhập LOCAL (email hoặc SĐT): kiểm tra rate-limit trước, chỉ tăng bộ đếm lỗi khi sai mật khẩu hoặc tài khoản bị khóa (403/2009)
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponseDTO>> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest)
    {
        String clientIp = httpRequest.getRemoteAddr();
        loginRateLimitService.checkAllowed(clientIp, request.getEmailOrPhone());
        try {
            AuthResponseDTO response = authService.login(request);
            auditEventService.recordAuthentication(response.getId(), true, false);
            return ResponseEntity.ok(ApiResponse.success("Đăng nhập thành công", response));
        } catch (AppException exception) {
            if (exception.getErrorCode() == ErrorCode.INVALID_CREDENTIALS
                    || exception.getErrorCode() == ErrorCode.USER_ACCOUNT_LOCKED) {
                loginRateLimitService.recordFailure(clientIp, request.getEmailOrPhone());
                auditEventService.recordAuthentication(null, false, false);
            }
            throw exception;
        }
    }

    // Đăng nhập bằng Google ID Token: giới hạn 30 lượt/IP trong 15 phút, xác thực OIDC ở backend và ghi audit log
    @PostMapping("/google")
    public ResponseEntity<ApiResponse<AuthResponseDTO>> loginWithGoogle(@Valid @RequestBody GoogleLoginRequest request, HttpServletRequest httpRequest){
        String clientIp = httpRequest.getRemoteAddr();
        loginRateLimitService.checkAllowed("google", clientIp, null, 30, 0);
        loginRateLimitService.recordAttempt("google", clientIp, null, 30, 0);
        try {
            AuthResponseDTO response = authService.loginWithGoogle(request.getIdToken());
            auditEventService.recordAuthentication(response.getId(), true, true);
            return ResponseEntity.ok(ApiResponse.success("Đăng nhập thông qua tài khoản Google thành công", response));
        } catch (AppException exception) {
            auditEventService.recordAuthentication(null, false, true);
            throw exception;
        }
    }
}
