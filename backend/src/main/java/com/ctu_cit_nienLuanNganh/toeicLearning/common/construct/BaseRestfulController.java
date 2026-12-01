package com.ctu_cit_nienLuanNganh.toeicLearning.common.construct;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

/**
 * Lớp controller trừu tượng định nghĩa sẵn bộ khung 5 endpoint CRUD chuẩn RESTful
 * (danh sách, chi tiết, tạo, cập nhật, xóa) cho các controller module kế thừa khi cần.
 */
public abstract class BaseRestfulController<ResDTO, Params, CreateReq, UpdateReq> {

    // Lấy danh sách phân trang/lọc theo query params
    @GetMapping
    @ResponseStatus(HttpStatus.OK)
    public abstract ResponseEntity<?> getAll(@ModelAttribute Params params);

    // Lấy chi tiết một bản ghi theo id dạng chuỗi (UUID)
    @GetMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public abstract ResponseEntity<?> getById(@PathVariable String id);

    // Tạo mới bản ghi, kiểm tra ràng buộc dữ liệu đầu vào qua @Validated
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public abstract ResponseEntity<?> create(@Validated @RequestBody CreateReq createReq);

    // Cập nhật toàn phần bản ghi theo id
    @PutMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    public abstract ResponseEntity<?> update(@PathVariable String id, @Validated @RequestBody UpdateReq updateReq);

    // Xóa bản ghi theo id, trả về 204 No Content khi không cần body
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public abstract ResponseEntity<?> delete(@PathVariable String id);
}
