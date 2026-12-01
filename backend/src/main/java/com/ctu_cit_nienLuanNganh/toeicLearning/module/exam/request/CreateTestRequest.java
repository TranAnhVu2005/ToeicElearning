package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TestStatus;
import lombok.Getter;
import lombok.Setter;

import java.util.List;
import java.math.BigDecimal;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Payload tạo mới hoặc cập nhật toàn bộ đề thi (dùng chung cho Admin tạo đề hệ thống và Teacher tạo đề lớp).
 * Bao gồm thông tin chung của đề, cấu hình VIP (chỉ Admin) và cây dữ liệu Part -> ContextQuestion -> Question.
 */
@Getter
@Setter
public class CreateTestRequest {
    @NotBlank(message = "Tên đề thi không được để trống")
    @Size(max = 255, message = "Tên đề thi tối đa 255 ký tự")
    private String titleTest; // Tên bộ đề (VD: ETS 2026 - Test 01)
    @Size(max = 2048, message = "Đường dẫn ảnh bìa tối đa 2048 ký tự")
    private String coverImageUrl;
    private Boolean clearCoverImage; // true nếu người tạo muốn gỡ ảnh bìa hiện tại khỏi đề
    private TestStatus status;       // Trạng thái đề thi (DRAFT hoặc PUBLISHED)
    private List<TestPartRequest> parts; // Danh sách các phần thi trong đề
    private Boolean isVip;           // Cờ đề VIP (đề lớp không được bật true)
    private BigDecimal vipPriceVnd;  // Giá bán VND nếu isVip = true
    private String classroomId;      // Không cho client tự gán khi tạo đề lớp (server lấy từ path variable)
}
