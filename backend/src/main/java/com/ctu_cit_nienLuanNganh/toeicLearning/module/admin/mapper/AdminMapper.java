package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.mapper;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.AdminResponseDTO;
import org.springframework.stereotype.Component;

/**
 * Mapper chuyển đổi User entity sang AdminResponseDTO để hiển thị trong danh sách quản trị.
 */
@Component
public class AdminMapper {
    public AdminResponseDTO toDTO(User user)
    {
        return AdminResponseDTO
                .builder()
                .id(user.getId())
                .userName(user.getUserName())
                .userEmail(user.getUserEmail())
                .userNumberphone(user.getUserNumberphone())
                .userAvatar(user.getUserAvatar())
                .isLocked(user.getIsLocked())
                .roleName(user.getRole() != null ? user.getRole().getRoleName() : "ROLE_USER")
                .createdAt(user.getCreatedAt())
                .updatedAt(user.getUpdatedAt())
                .build();
    }
}
