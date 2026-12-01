package com.ctu_cit_nienLuanNganh.toeicLearning.module.payment.dto;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/**
 * Request khởi tạo thanh toán mua đề VIP; chỉ nhận testId vì giá đề luôn được đọc từ DB phía server.
 */
@Getter
@Setter
public class VipCheckoutRequest {
    @NotBlank
    @Size(max = 36)
    private String testId;
}
