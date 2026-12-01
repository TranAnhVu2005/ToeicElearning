package com.ctu_cit_nienLuanNganh.toeicLearning.common.dto;

import lombok.Getter;
import lombok.Setter;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.util.Locale;
import java.util.Set;

/**
 * Tham số phân trang, sắp xếp và tìm kiếm từ khóa nhận từ query string (ví dụ {@code @ModelAttribute}).
 * Có cơ chế whitelist {@code sortBy} và chặn biên trang/kích thước trang trước khi chuyển thành {@link Pageable}.
 */
@Getter
@Setter
public class PageParams {
    // Danh sách tên thuộc tính Entity được phép sắp xếp để tránh client truyền field lạ gây lỗi JPQL hoặc dò cấu trúc DB
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of(
            "id", "createdAt", "updatedAt", "userName", "userEmail",
            "isLocked", "totalScore", "currentStreak", "highestStreak",
            "titleTest", "status"
    );

    // Số trang tính từ 1 cho thân thiện với frontend (mặc định trang 1)
    private int numberPage = 1;

    // Số bản ghi trên mỗi trang (mặc định 10)
    private int sizeOfPage = 10;

    // Tên trường dùng để sắp xếp (phải nằm trong ALLOWED_SORT_FIELDS, mặc định createdAt)
    private String sortBy = "createdAt";

    // Chiều sắp xếp: ASC hoặc DESC
    private String direction = "DESC";

    // Từ khóa tìm kiếm tùy chọn
    private String keyWord = "";

    /**
     * Chuyển đổi tham số từ client sang {@link Pageable} an toàn cho Spring Data JPA:
     * - Giới hạn page tối đa 10.000 và đổi từ 1-based sang 0-based.
     * - Giới hạn size trong khoảng 1..100 (ngoài khoảng sẽ fallback về 10).
     * - Chỉ nhận sortBy thuộc whitelist, mặc định rơi về createdAt.
     */
    public Pageable toPageable() {
        String safeDirection = direction == null ? "desc" : direction.toLowerCase(Locale.ROOT);
        Sort.Direction sortDirection = "asc".equalsIgnoreCase(safeDirection) ? Sort.Direction.ASC : Sort.Direction.DESC;
        String safeSortBy = (sortBy != null && ALLOWED_SORT_FIELDS.contains(sortBy.trim()))
                ? sortBy.trim() : "createdAt";
        int size = (sizeOfPage <= 0 || sizeOfPage > 100) ? 10 : sizeOfPage;
        int page = Math.min(10_000, Math.max(1, numberPage)) - 1;
        return PageRequest.of(page, size, Sort.by(sortDirection, safeSortBy));
    }
}
