package com.ctu_cit_nienLuanNganh.toeicLearning.common.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonView;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.data.domain.Page;

import java.util.List;

/**
 * DTO đóng gói kết quả phân trang trả về cho frontend, bọc lại {@link Page} của Spring Data
 * để chỉ giữ các trường cần thiết và đồng bộ số trang bắt đầu từ 1.
 */
@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PageResponse<T> {
    // Danh sách dữ liệu của trang hiện tại
    @JsonView(ApiViews.Public.class)
    private List<T> content;

    // Số trang hiện tại (đã chuyển về 1-based để khớp với tham số client gửi lên)
    @JsonView(ApiViews.Public.class)
    private int pageNumber;

    // Số phần tử tối đa trên một trang
    @JsonView(ApiViews.Public.class)
    private int pageSize;

    // Tổng số bản ghi khớp điều kiện trong database
    @JsonView(ApiViews.Public.class)
    private long totalElements;

    // Tổng số trang
    @JsonView(ApiViews.Public.class)
    private int totalPages;

    // Cờ báo đang ở trang đầu tiên
    @JsonView(ApiViews.Public.class)
    @JsonProperty("isFirst")
    private boolean isFirst;

    // Cờ báo đã ở trang cuối cùng
    @JsonView(ApiViews.Public.class)
    @JsonProperty("isLast")
    private boolean isLast;

    /**
     * Chuyển từ {@link Page} (0-based) của Spring Data sang {@link PageResponse} (1-based).
     */
    public static <T> PageResponse<T> of(Page<T> page) {
        return PageResponse.<T>builder()
                .content(page.getContent())
                .pageNumber(page.getNumber() + 1)
                .pageSize(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .isFirst(page.isFirst())
                .isLast(page.isLast())
                .build();
    }
}
