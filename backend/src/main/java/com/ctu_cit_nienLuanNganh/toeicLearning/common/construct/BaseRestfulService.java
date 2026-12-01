package com.ctu_cit_nienLuanNganh.toeicLearning.common.construct;

import org.springframework.data.domain.Page;

/**
 * Lớp service trừu tượng ghép cặp với {@link BaseRestfulController}, quy định bộ khung 5 thao tác
 * CRUD cơ bản ở tầng nghiệp vụ.
 */
public abstract class BaseRestfulService<ResDTO, Params, CreateReq, UpdateReq> {

    // Lấy trang dữ liệu theo bộ tham số lọc/phân trang
    public abstract Page<ResDTO> getAll(Params params);

    // Tìm chi tiết một bản ghi theo id
    public abstract ResDTO getById(String id);

    // Tạo mới bản ghi từ request DTO
    public abstract ResDTO create(CreateReq createReq);

    // Cập nhật bản ghi theo id
    public abstract ResDTO update(String id, UpdateReq updateReq);

    // Xóa bản ghi theo id
    public abstract void delete(String id);
}
