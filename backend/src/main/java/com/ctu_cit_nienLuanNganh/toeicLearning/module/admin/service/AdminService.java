package com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.service;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.PageParams;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.PageResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.dto.AdminResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.admin.request.LockUserRequest;

/**
 * Interface nghiệp vụ quản trị người dùng, được AdminController gọi và triển khai trong AdminServiceImpl.
 */
public interface AdminService {
    PageResponse<AdminResponseDTO> getAllUsers(PageParams pageParams);
    AdminResponseDTO lockUser(User currentUser, LockUserRequest request);
}
