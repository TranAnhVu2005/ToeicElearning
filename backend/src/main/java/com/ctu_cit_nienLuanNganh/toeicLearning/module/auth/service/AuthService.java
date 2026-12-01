package com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.service;

import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.dto.AuthResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.request.LoginRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.request.RegisterRequest;

/**
 * Interface nghiệp vụ xác thực (đăng ký, đăng nhập mật khẩu, đăng nhập Google),
 * được AuthController gọi và triển khai trong AuthServiceImpl.
 */
public interface AuthService {
    AuthResponseDTO register(RegisterRequest request);
    AuthResponseDTO login(LoginRequest request);
    AuthResponseDTO loginWithGoogle(String idToken);
}
