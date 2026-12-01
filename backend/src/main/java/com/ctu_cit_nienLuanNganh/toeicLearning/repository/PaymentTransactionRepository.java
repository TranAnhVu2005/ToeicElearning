package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.PaymentTransaction;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

import java.time.LocalDateTime;

/**
 * Truy vấn giao dịch thanh toán PayOS (PaymentTransaction).
 * Dùng cho luồng tạo đơn/xác nhận webhook PayOS, kiểm tra lịch sử mua đề VIP hoặc phí đăng ký giáo viên, và tra cứu giao dịch phía Admin.
 */
public interface PaymentTransactionRepository extends BaseRepository<PaymentTransaction, String> {
    // Khóa bản ghi giao dịch theo payos_order_code khi nhận webhook/verify PayOS để đảm bảo xử lý idempotent, tránh cấp quyền trùng.
    // Dùng native SQL SELECT ... FOR UPDATE vì Hibernate 7.4 sinh "FOR UPDATE OF alias" không tương thích MariaDB.
    @Query(value = "SELECT p.* FROM payment_transaction p WHERE p.payos_order_code = :orderCode FOR UPDATE", nativeQuery = true)
    Optional<PaymentTransaction> findForUpdateByPayosOrderCode(@Param("orderCode") String orderCode);

    Optional<PaymentTransaction> findByPayosOrderCodeAndUser_Id(String payosOrderCode, String userId);
    Page<PaymentTransaction> findByUser_IdOrderByPaymentDateDesc(String userId, Pageable pageable);
    Optional<PaymentTransaction> findTopByTeacherApplication_IdOrderByPaymentDateDesc(String applicationId);
    Optional<PaymentTransaction> findTopByUser_IdAndTest_IdAndProductTypeOrderByPaymentDateDesc(
            String userId, String testId, String productType);
    boolean existsByTest_Id(String testId);
    boolean existsByTeacherApplication_IdAndStatus(String applicationId, String status);

    // Tìm kiếm và lọc giao dịch có phân trang cho Admin (lọc theo trạng thái, loại sản phẩm, khoảng ngày, từ khóa user/mã đơn).
    // Dùng JOIN FETCH p.user để tránh N+1 query khi map sang DTO, nên phải tách riêng countQuery không có FETCH để Spring Data phân trang được.
    @Query(value = "SELECT p FROM PaymentTransaction p JOIN FETCH p.user u " +
            "WHERE (:status IS NULL OR p.status = :status) " +
            "AND (:productType IS NULL OR p.productType = :productType) " +
            "AND (:fromDate IS NULL OR p.paymentDate >= :fromDate) " +
            "AND (:toDate IS NULL OR p.paymentDate <= :toDate) " +
            "AND (:keyword IS NULL OR :keyword = '' OR " +
            "LOWER(u.userName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(u.userEmail) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(p.payosOrderCode) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(COALESCE(p.productNameSnapshot, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(COALESCE(p.payosReference, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))) ",
            countQuery = "SELECT COUNT(p) FROM PaymentTransaction p JOIN p.user u " +
                    "WHERE (:status IS NULL OR p.status = :status) " +
                    "AND (:productType IS NULL OR p.productType = :productType) " +
                    "AND (:fromDate IS NULL OR p.paymentDate >= :fromDate) " +
                    "AND (:toDate IS NULL OR p.paymentDate <= :toDate) " +
                    "AND (:keyword IS NULL OR :keyword = '' OR " +
                    "LOWER(u.userName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
                    "LOWER(u.userEmail) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
                    "LOWER(p.payosOrderCode) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
                    "LOWER(COALESCE(p.productNameSnapshot, '')) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
                    "LOWER(COALESCE(p.payosReference, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))) ")
    Page<PaymentTransaction> searchForAdmin(@Param("status") String status,
                                            @Param("fromDate") LocalDateTime fromDate,
                                            @Param("toDate") LocalDateTime toDate,
                                            @Param("keyword") String keyword,
                                            @Param("productType") String productType,
                                            Pageable pageable);
}
