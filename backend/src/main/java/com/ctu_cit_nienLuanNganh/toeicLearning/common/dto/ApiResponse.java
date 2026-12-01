package com.ctu_cit_nienLuanNganh.toeicLearning.common.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonView;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Lớp bao bọc JSON response chuẩn cho toàn bộ REST API.
 * Mọi controller và {@link com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.GlobalExceptionHandler}
 * đều trả về cùng cấu trúc {@code code / message / data / timestamp} để frontend xử lý đồng nhất.
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL) // Ẩn các trường null (ví dụ data khi chỉ trả message lỗi)
public class ApiResponse<T> {
    // Mã nghiệp vụ: 1000 là thành công, các mã lỗi khác khớp theo ErrorCode
    @Builder.Default
    @JsonView(ApiViews.Public.class)
    private int code = 1000;

    // Thông điệp mô tả kết quả cho client
    @JsonView(ApiViews.Public.class)
    private String message;

    // Payload dữ liệu trả về (có thể là DTO, PageResponse hoặc Map lỗi field)
    @JsonView(ApiViews.Public.class)
    private T data;

    // Thời điểm server tạo response
    @Builder.Default
    @JsonView(ApiViews.Public.class)
    @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")
    private LocalDateTime timestamp = LocalDateTime.now();

    // Tạo response thành công kèm thông điệp tùy chỉnh và dữ liệu
    public static <T> ApiResponse<T> success(String message, T data){
        return ApiResponse.<T>builder()
                .code(1000)
                .message(message)
                .data(data)
                .build();
    }

    // Tạo response thành công kèm dữ liệu và thông điệp mặc định
    public static <T> ApiResponse<T> success(T data){
        return ApiResponse.<T>builder()
                .code(1000)
                .message("Thao tác thành công")
                .data(data)
                .build();
    }

    // Tạo response thành công chỉ có thông điệp (thường dùng cho xóa hoặc xác nhận thao tác)
    public static <T> ApiResponse<T> success(String message) {
        return ApiResponse.<T>builder()
                .code(1000)
                .message(message)
                .build();
    }

    // Tạo response lỗi theo mã lỗi và thông điệp từ ErrorCode
    public static <T> ApiResponse<T> error(int code, String message) {
        return ApiResponse.<T>builder()
                .code(code)
                .message(message)
                .build();
    }

    // Tạo response lỗi có kèm chi tiết (ví dụ Map<field, message> khi validate form thất bại)
    public static <T> ApiResponse<T> error(int code, String message, T errors) {
        return ApiResponse.<T>builder()
                .code(code)
                .message(message)
                .data(errors)
                .build();
    }


}
