package com.ctu_cit_nienLuanNganh.toeicLearning.module.user.service;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.service.CloudinaryService;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.service.AuditEventService;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.UserRepository;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.dto.UserResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.mapper.UserMapper;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request.UserChangePasswordRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request.SetLocalPasswordRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request.UserUpdateProfileRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.service.GoogleIdTokenVerifier;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.notification.service.NotificationService;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

/**
 * Triển khai nghiệp vụ quản lý hồ sơ và mật khẩu của người dùng (UserController -> UserServiceImpl).
 * Phối hợp UserRepository (dùng SELECT ... FOR UPDATE cho thao tác ghi), CloudinaryService,
 * GoogleIdTokenVerifier, AuditEventService và NotificationService.
 */
@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService{
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final AuditEventService auditEventService;
    private final CloudinaryService cloudinaryService;
    private final GoogleIdTokenVerifier googleIdTokenVerifier;
    private final NotificationService notificationService;

    // Đọc lại user mới nhất từ DB (kèm role) để trả streak, tổng điểm và trạng thái mật khẩu
    @Override
    public UserResponseDTO viewProfile(User u) {
        User user = userRepository.findByIdWithRole(u.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        return userMapper.toDTO(user);
    }

    // Cập nhật hồ sơ: khóa bản ghi FOR UPDATE -> kiểm tra isLocked -> kiểm tra trùng email/SĐT mới
    // -> nếu có upload ảnh mới thì tải lên Cloudinary, lưu DB xong mới xóa ảnh cũ để tránh mất ảnh khi lỗi
    @Override
    @Transactional
    public UserResponseDTO updateProfile(User currentUser, UserUpdateProfileRequest request) {
        User user = userRepository.findByIdWithRoleForUpdate(currentUser.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        if (Boolean.TRUE.equals(user.getIsLocked())) {
            throw new AppException(ErrorCode.USER_ACCOUNT_LOCKED);
        }
        String previousAvatarUrl = null;

        if(request.getUserName() != null)
        {
            String trimmedName = request.getUserName().trim();
            if (trimmedName.isBlank()) {
                throw new AppException(ErrorCode.VALIDATION_ERROR);
            }
            user.setUserName(trimmedName);
        }
        if(request.getUserEmail() != null && !request.getUserEmail().isBlank())
        {
            String newEmail = request.getUserEmail().trim().toLowerCase();
            if(!newEmail.equalsIgnoreCase(user.getUserEmail()))
            {
                if(userRepository.existsByUserEmail(newEmail))
                {
                    throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
                }
                user.setUserEmail(newEmail);
            }
        }
        if(request.getUserNumberphone() != null && !request.getUserNumberphone().isBlank())
        {
            String newNumberphone = request.getUserNumberphone().trim();
            if(!newNumberphone.equals(user.getUserNumberphone()))
            {
                if(userRepository.existsByUserNumberphone(newNumberphone))
                {
                    throw new AppException(ErrorCode.PHONE_ALREADY_EXISTS);
                }
                user.setUserNumberphone(newNumberphone);
            }
        }

        // Kiểm tra !isEmpty() vì client có thể gửi trường file rỗng (0 byte) trong multipart form
        if(request.getFile()!=null && !request.getFile().isEmpty()){
            previousAvatarUrl = user.getUserAvatar();
            String newAvatarUrl = cloudinaryService.uploadFile(request.getFile(),"Resource/toeic-learning/avatars");
            user.setUserAvatar(newAvatarUrl);
        }


        User updatedUser = userRepository.save(user);
        if (previousAvatarUrl != null && !previousAvatarUrl.isBlank()) {
            cloudinaryService.deleteFileByUrl(previousAvatarUrl);
        }
        return userMapper.toDTO(updatedUser);
    }

    // Đổi mật khẩu cục bộ:
    // - Khóa dòng user FOR UPDATE, chặn tài khoản bị khóa hoặc tài khoản Google-only chưa có mật khẩu local
    // - Đối chiếu mật khẩu cũ và không cho phép đặt lại trùng mật khẩu hiện tại
    // - Tăng authVersion để vô hiệu hóa toàn bộ JWT cũ đang tồn tại, ghi audit log và gửi thông báo bảo mật
    @Override
    @Transactional
    public void changePassword(User currentUser, UserChangePasswordRequest request) {
        User user = userRepository.findByIdWithRoleForUpdate(currentUser.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        if (Boolean.TRUE.equals(user.getIsLocked())) {
            throw new AppException(ErrorCode.USER_ACCOUNT_LOCKED);
        }

        if (user.getUserPassword() == null || user.getUserPassword().isBlank()) {
            throw new AppException(ErrorCode.LOCAL_PASSWORD_NOT_SET);
        }
        if(!passwordEncoder.matches(request.getOldUserPassword(), user.getUserPassword()))
        {
            throw new AppException(ErrorCode.OLD_PASSWORD_INCORRECT);
        }
        if(passwordEncoder.matches(request.getNewUserPassword(), user.getUserPassword()))
        {
            throw new AppException(ErrorCode.NEW_PASSWORD_SAME_AS_OLD);
        }
        user.setUserPassword(passwordEncoder.encode(request.getNewUserPassword()));
        user.setAuthVersion((user.getAuthVersion() == null ? 0 : user.getAuthVersion()) + 1);
        userRepository.save(user);
        auditEventService.record(user, "PASSWORD_CHANGED", "USER", user.getId(), "credentialChanged=true");
        notificationService.createNotification(
                user,
                "Mật khẩu tài khoản đã được cập nhật",
                "Mật khẩu đăng nhập của bạn vừa được thay đổi thành công. Các phiên đăng nhập cũ đã được thu hồi để bảo vệ an toàn tài khoản.",
                "ACCOUNT_SECURITY",
                "/profile"
        );
    }

    // Đặt mật khẩu cục bộ cho tài khoản Google-only:
    // - Chỉ cho phép nếu user đã có googleSub và chưa từng đặt userPassword
    // - Ép xác thực lại Google ID token mới phát hành <= 5 phút (verifyRecent) và phải khớp đúng googleSub của user
    // - Mã hóa mật khẩu, tăng authVersion để buộc đăng nhập lại, ghi audit log và gửi thông báo bảo mật
    @Override
    @Transactional
    public void setLocalPassword(User currentUser, SetLocalPasswordRequest request) {
        User user = userRepository.findByIdWithRoleForUpdate(currentUser.getId())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        if (Boolean.TRUE.equals(user.getIsLocked())) throw new AppException(ErrorCode.USER_ACCOUNT_LOCKED);
        if (user.getGoogleSub() == null || user.getGoogleSub().isBlank()) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }
        if (user.getUserPassword() != null && !user.getUserPassword().isBlank()) {
            throw new AppException(ErrorCode.LOCAL_PASSWORD_ALREADY_SET);
        }

        GoogleIdTokenVerifier.VerifiedGoogleIdentity identity = googleIdTokenVerifier.verifyRecent(request.getGoogleIdToken());
        if (!user.getGoogleSub().equals(identity.subject())) throw new AppException(ErrorCode.UNAUTHENTICATED);

        user.setUserPassword(passwordEncoder.encode(request.getNewUserPassword()));
        user.setAuthVersion((user.getAuthVersion() == null ? 0 : user.getAuthVersion()) + 1);
        userRepository.save(user);
        auditEventService.record(user, "LOCAL_PASSWORD_SET", "USER", user.getId(), "credentialChanged=true");
        notificationService.createNotification(
                user,
                "Đã thiết lập mật khẩu đăng nhập cục bộ",
                "Tài khoản liên kết Google của bạn đã được thiết lập thêm mật khẩu đăng nhập cục bộ thành công.",
                "ACCOUNT_SECURITY",
                "/profile"
        );
    }
}
