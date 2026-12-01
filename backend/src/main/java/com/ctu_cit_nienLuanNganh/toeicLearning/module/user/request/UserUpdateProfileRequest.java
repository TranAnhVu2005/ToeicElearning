package com.ctu_cit_nienLuanNganh.toeicLearning.module.user.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.multipart.MultipartFile;

/**
 * Form dữ liệu multipart cho API PATCH /api/user/updateprofile (hứng qua @ModelAttribute);
 * các trường đều tùy chọn, chỉ trường nào khác null/blank mới được cập nhật.
 */
@Getter
@Setter
public class UserUpdateProfileRequest {
    @Size(max = 100, message = "Tên người dùng tối đa 100 ký tự")
    private String userName;

    @Email(message = "Email not valid!")
    @Size(max = 255)
    private String userEmail;

    @Pattern(regexp = "^0\\d{9}$", message = "Number phone must begin with 0 and have 10 characters")
    private String userNumberphone;

    private String userAvatar;

    private MultipartFile file;
}
