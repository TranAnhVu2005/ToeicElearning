package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import org.hibernate.annotations.CreationTimestamp;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `payment_transaction` trong MySQL — lưu lịch sử giao dịch thanh toán qua cổng PayOS
 * cho 2 loại sản phẩm: nâng cấp/đăng ký giáo viên (`TEACHER_APPLICATION`) và mua quyền truy cập đề VIP (`TEST_VIP`).
 * Quan hệ khóa ngoại: `user_id` -> `user`, `teacher_application_id` -> `teacher_application`, `test_id` -> `test`.
 * Ràng buộc unique trên `payos_order_code` giúp đối soát giao dịch và xử lý webhook PayOS idempotent.
 */
@Entity
@Table(name = "payment_transaction")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class PaymentTransaction extends BaseEntity {
    // Người dùng thực hiện thanh toán
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // Số tiền giao dịch (VND) được server snapshot tại thời điểm tạo link checkout, không tin số tiền từ client
    @Column(name = "amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal amount;

    // Mã đơn hàng duy nhất gửi sang PayOS (khi tạo lại QR cho đơn hết hạn sẽ cập nhật mã mới)
    @Column(name = "payos_order_code", nullable = false, unique = true, length = 100)
    private String payosOrderCode;

    // Loại sản phẩm thanh toán: TEACHER_APPLICATION hoặc TEST_VIP
    @Column(name = "product_type", length = 40)
    private String productType;

    // Hồ sơ đăng ký giáo viên gắn với giao dịch (nếu productType = TEACHER_APPLICATION)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teacher_application_id")
    private TeacherApplication teacherApplication;

    // Đề thi VIP gắn với giao dịch (nếu productType = TEST_VIP)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_id")
    private Test test;

    // Tên sản phẩm chụp lại tại thời điểm checkout để lịch sử giao dịch không bị sai lệch nếu đề đổi tên sau này
    @Column(name = "product_name_snapshot", length = 255)
    private String productNameSnapshot;

    // Trạng thái nội bộ của giao dịch: PENDING, SUCCESS, FAILED, CANCELLED, EXPIRED
    @Column(name = "status", nullable = false, length = 20)
    private String status;

    // Thời điểm tạo bản ghi giao dịch
    @CreationTimestamp
    @Column(name = "payment_date")
    private LocalDateTime paymentDate;

    // Mã tham chiếu giao dịch do PayOS trả về qua webhook hoặc API kiểm tra trạng thái
    @Column(name = "payos_reference", length = 64)
    private String payosReference;

    // Mã phản hồi từ PayOS (ví dụ "00" khi thành công)
    @Column(name = "payos_code", length = 16)
    private String payosCode;

    // Trạng thái gốc phía PayOS (PAID, PENDING, CANCELLED, EXPIRED...)
    @Column(name = "payos_status", length = 16)
    private String payosStatus;

    // Thời điểm xác nhận thanh toán thành công từ webhook hoặc đồng bộ PayOS
    @Column(name = "paid_at")
    private LocalDateTime paidAt;
}
