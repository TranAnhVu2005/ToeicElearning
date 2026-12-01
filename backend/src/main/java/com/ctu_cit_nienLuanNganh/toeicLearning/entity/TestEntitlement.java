package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `test_entitlement` trong MySQL — ghi nhận quyền sở hữu/truy cập vĩnh viễn một đề VIP của người dùng sau khi thanh toán.
 * Quan hệ khóa ngoại: `user_id` -> `user`, `test_id` -> `test`, `payment_transaction_id` -> `payment_transaction` (unique).
 * Ràng buộc unique `uk_test_entitlement_user_test` trên cặp `(user_id, test_id)` đảm bảo webhook PayOS chạy lặp lại vẫn không cấp trùng quyền.
 */
@Entity
@Table(name = "test_entitlement", uniqueConstraints = {
        @UniqueConstraint(name = "uk_test_entitlement_user_test", columnNames = {"user_id", "test_id"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class TestEntitlement extends BaseCreatedEntity {
    // Người dùng được cấp quyền làm đề VIP
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Đề VIP đã mua
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_id", nullable = false)
    private Test test;

    // Giao dịch PayOS đã xác nhận thanh toán thành công (unique 1-1 để truy vết đối soát)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_transaction_id", nullable = false, unique = true)
    private PaymentTransaction paymentTransaction;

    // Nguồn cấp quyền (ví dụ: PAYMENT)
    @Column(name = "source", nullable = false, length = 20)
    private String source;
}
