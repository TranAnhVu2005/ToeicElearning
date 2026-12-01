package com.ctu_cit_nienLuanNganh.toeicLearning.module.user;

import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.dto.UserResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request.UserChangePasswordRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request.SetLocalPasswordRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request.UserUpdateProfileRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.service.UserService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.service.UserPresenceService;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * Controller tài khoản cá nhân (/api/user), mọi endpoint đều yêu cầu đã đăng nhập và lấy user từ JWT (@AuthenticationPrincipal).
 * Gồm: gửi heartbeat online (/presence), xem/cập nhật hồ sơ (/me, /updateprofile),
 * đổi mật khẩu (/changepassword) và thiết lập mật khẩu cục bộ cho tài khoản Google-only (/setpassword).
 */
@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;
    private final UserPresenceService userPresenceService;

    // Ghi nhận người dùng đang hoạt động (client gọi định kỳ; DB giới hạn ghi tối đa 1 lần/phút)
    @PostMapping("/presence")
    public ResponseEntity<ApiResponse<Void>> heartbeat(@AuthenticationPrincipal User currentUser) {
        userPresenceService.heartbeat(currentUser);
        return ResponseEntity.ok(ApiResponse.success("Đã ghi nhận hoạt động"));
    }

    // Lấy thông tin hồ sơ mới nhất của chính user đang đăng nhập (kèm streak, tổng điểm và trạng thái mật khẩu local)
    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserResponseDTO>>  viewProfile(@AuthenticationPrincipal User currentUser)
    {
        UserResponseDTO response = userService.viewProfile(currentUser);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // Cập nhật tên, email, SĐT và/hoặc ảnh đại diện (nhận multipart/form-data qua @ModelAttribute); dùng PATCH để trả 200 kèm DTO mới
    @PatchMapping("/updateprofile")
    public ResponseEntity<ApiResponse<UserResponseDTO>> updateProfile(
            @AuthenticationPrincipal User currentUser,
            @Validated @ModelAttribute UserUpdateProfileRequest request
    ) {
        UserResponseDTO response = userService.updateProfile(currentUser, request);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // Đổi mật khẩu cho tài khoản đã có mật khẩu local; thành công sẽ tăng authVersion để thu hồi các token cũ
    @PostMapping("/changepassword")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody UserChangePasswordRequest request
    )
    {
        userService.changePassword(currentUser, request);
        return ResponseEntity.ok(ApiResponse.success("Đổi mật khẩu thành công"));
    }

    // Thiết lập mật khẩu local lần đầu cho tài khoản đăng nhập bằng Google (bắt buộc kèm Google ID token mới <= 5 phút)
    @PostMapping("/setpassword")
    public ResponseEntity<ApiResponse<Void>> setLocalPassword(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody SetLocalPasswordRequest request
    ) {
        userService.setLocalPassword(currentUser, request);
        return ResponseEntity.ok(ApiResponse.success("Đã thiết lập mật khẩu. Vui lòng đăng nhập lại."));
    }
}
