package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.TestEntitlement;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;

/**
 * Truy vấn quyền sở hữu đề thi VIP (TestEntitlement) sau khi người dùng thanh toán thành công qua PayOS.
 * Dùng để kiểm tra học viên đã mở khóa đề VIP trước khi cho xem/làm bài.
 */
public interface TestEntitlementRepository extends BaseRepository<TestEntitlement, String> {
    boolean existsByUser_IdAndTest_Id(String userId, String testId);
}
