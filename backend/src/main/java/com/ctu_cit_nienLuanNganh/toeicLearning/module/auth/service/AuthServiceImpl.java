package com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.service;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.RoleType;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Role;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.dto.AuthResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.mapper.AuthMapper;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.RoleRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.UserRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.request.LoginRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.request.RegisterRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.notification.service.NotificationService;
import com.ctu_cit_nienLuanNganh.toeicLearning.security.JwtService;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * Service xử lý nghiệp vụ đăng ký và đăng nhập (AuthController -> AuthServiceImpl).
 * Phối hợp UserRepository, PasswordEncoder, GoogleIdTokenVerifier, JwtService và NotificationService
 * để tạo/xác thực tài khoản, gửi thông báo chào mừng và phát hành JWT.
 */
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService{
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final AuthMapper authMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final GoogleIdTokenVerifier googleIdTokenVerifier;
    private final NotificationService notificationService;

    // Tạo tài khoản LOCAL mới: chuẩn hóa email/tên/SĐT -> kiểm tra trùng -> mã hóa BCrypt & gán ROLE_USER
    // -> lưu DB -> gửi thông báo WELCOME dẫn về /courses -> trả kèm JWT để vào thẳng phiên đăng nhập
    @Override
    @Transactional
    public AuthResponseDTO register(RegisterRequest request) {
        String normalizedName = request.getUserName() == null ? "" : request.getUserName().trim();
        String normalizedEmail = request.getUserEmail() == null ? "" : request.getUserEmail().trim().toLowerCase(java.util.Locale.ROOT);
        String normalizedPhone = request.getUserNumberphone() == null ? "" : request.getUserNumberphone().trim();
        if (normalizedName.isBlank() || normalizedEmail.isBlank() || normalizedPhone.isBlank()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR);
        }
        if(userRepository.existsByUserEmail(normalizedEmail))
        {
            throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
        }
        if(userRepository.existsByUserNumberphone(normalizedPhone)) {
            throw new AppException(ErrorCode.PHONE_ALREADY_EXISTS);
        }

        Role defaultRole = roleRepository.findByRoleName(RoleType.ROLE_USER.name())
                .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_FOUND));

        User newUser = User.builder()
                .userName(normalizedName)
                .userEmail(normalizedEmail)
                .userNumberphone(normalizedPhone)
                .userPassword(passwordEncoder.encode(request.getUserPassword()))
                .authProvider("LOCAL")
                .role(defaultRole)
                .isLocked(false)
                .currentStreak(0)
                .highestStreak(0)
                .totalScore(0)
                .build();
        User savedUser = userRepository.save(newUser);
        notificationService.createNotification(
                savedUser,
                "Chào mừng bạn đến với TOEIC ELearning",
                "Tài khoản của bạn đã được khởi tạo thành công. Hãy khám phá thư viện đề thi TOEIC để luyện tập theo từng Part, làm Full Test 200 câu hoặc luyện nghe chép chính tả.",
                "WELCOME",
                "/courses"
        );
        return authMapper.toDTO(savedUser, jwtService.generateToken(savedUser));
    }

    // Đăng nhập LOCAL: tìm theo email (nếu có '@') hoặc SĐT -> kiểm tra isLocked (trả 403 / code 2009)
    // -> đối chiếu mật khẩu BCrypt -> trả JWT. Trả lỗi chung INVALID_CREDENTIALS để tránh lộ tài khoản tồn tại hay chưa
    @Override
    public AuthResponseDTO login(LoginRequest request) {
        String identifier = request.getEmailOrPhone() == null ? "" : request.getEmailOrPhone().trim();
        User user;

        if(identifier.contains("@"))
        {
            user = userRepository.findByUserEmailWithRole(identifier.toLowerCase(java.util.Locale.ROOT))
                    .orElseThrow(() -> new AppException(ErrorCode.INVALID_CREDENTIALS));
        }
        else {
            user = userRepository.findByUserNumberPhoneWithRole(identifier)
                    .orElseThrow(() -> new AppException(ErrorCode.INVALID_CREDENTIALS));
        }

        if (Boolean.TRUE.equals(user.getIsLocked())) {
            throw new AppException(ErrorCode.USER_ACCOUNT_LOCKED);
        }

        if (user.getUserPassword() == null
                || !passwordEncoder.matches(request.getUserPassword(), user.getUserPassword()))
        {
            throw new AppException(ErrorCode.INVALID_CREDENTIALS);
        }
        return authMapper.toDTO(user, jwtService.generateToken(user));
    }

    // Đăng nhập Google OIDC:
    // 1. Xác minh chữ ký RS256 & claims của idToken qua GoogleIdTokenVerifier
    // 2. Tìm user ưu tiên theo googleSub, fallback theo email để liên kết tài khoản sẵn có
    // 3. Nếu user đã tồn tại: chặn nếu bị khóa (403/2009) hoặc lệch googleSub; chỉ bổ sung tên/avatar nếu đang trống
    // 4. Nếu user mới: tạo tài khoản authProvider=GOOGLE và gửi thông báo WELCOME, sau đó cấp JWT nội bộ
    @Override
    @Transactional
    public AuthResponseDTO loginWithGoogle(String idToken) {
        GoogleIdTokenVerifier.VerifiedGoogleIdentity identity = googleIdTokenVerifier.verify(idToken);
        Optional<User> existingUserOpt = userRepository.findByGoogleSubWithRole(identity.subject());
        if (existingUserOpt.isEmpty()) {
            existingUserOpt = userRepository.findByUserEmailWithRole(identity.email());
        }
        User user;
        if(existingUserOpt.isPresent()){
            user = existingUserOpt.get();
            if(Boolean.TRUE.equals(user.getIsLocked())){
                throw new AppException(ErrorCode.USER_ACCOUNT_LOCKED);
            }
            if (user.getGoogleSub() != null && !user.getGoogleSub().equals(identity.subject())) {
                throw new AppException(ErrorCode.UNAUTHENTICATED);
            }
            user.setGoogleSub(identity.subject());
            if (user.getUserPassword() == null || user.getUserPassword().isBlank()) {
                user.setAuthProvider("GOOGLE");
            }
            if (identity.name() != null && (user.getUserName() == null || user.getUserName().isBlank())) {
                user.setUserName(identity.name());
            }
            if(identity.picture()!=null && (user.getUserAvatar() == null || user.getUserAvatar().isEmpty())) {
                user.setUserAvatar(identity.picture());
            }
            userRepository.save(user);
        }
        else{
            Role defaultRole = roleRepository.findByRoleName(RoleType.ROLE_USER.name())
                    .orElseThrow(()-> new AppException(ErrorCode.ROLE_NOT_FOUND));

            User newUser = User.builder()
                    .userName(identity.name())
                    .userEmail(identity.email())
                    .userAvatar(identity.picture())
                    .googleSub(identity.subject())
                    .authProvider("GOOGLE")
                    .role(defaultRole)
                    .isLocked(false)
                    .currentStreak(0)
                    .highestStreak(0)
                    .totalScore(0)
                    .build();
            user = userRepository.save(newUser);
            notificationService.createNotification(
                    user,
                    "Chào mừng bạn đến với TOEIC ELearning",
                    "Tài khoản Google của bạn đã được liên kết thành công. Hãy khám phá thư viện đề thi TOEIC để bắt đầu luyện tập ngay hôm nay.",
                    "WELCOME",
                    "/courses"
            );
        }
        String appAccessToken = jwtService.generateToken(user);
        return authMapper.toDTO(user, appAccessToken);
    }
}
