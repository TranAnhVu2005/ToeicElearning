package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TestStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;

/**
 * Payload cập nhật nhanh thông tin chung của đề hệ thống (PATCH /api/exam/update/{testID}/metadata).
 * Cho phép đổi tên, ảnh bìa, trạng thái và cấu hình VIP mà không cần gửi lại toàn bộ 200 câu hỏi.
 */
@Getter
@Setter
public class TestMetadataRequest {
    @NotBlank(message = "Tên đề thi không được để trống")
    @Size(max = 255, message = "Tên đề thi tối đa 255 ký tự")
    private String titleTest;

    @Size(max = 2048, message = "Đường dẫn ảnh bìa tối đa 2048 ký tự")
    private String coverImageUrl;

    private Boolean clearCoverImage; // true để xóa ảnh bìa cũ khỏi đề

    private TestStatus status;       // DRAFT hoặc PUBLISHED (chuyển sang PUBLISHED sẽ chạy validate toàn đề)

    private Boolean isVip;           // Bật/tắt chế độ bán đề VIP

    private BigDecimal vipPriceVnd;  // Giá VND nguyên dương nếu isVip = true
}
