package com.ctu_cit_nienLuanNganh.toeicLearning.common.dto;

/**
 * Tập hợp các marker interface dùng với {@code @JsonView} của Jackson để kiểm soát mức độ lộ dữ liệu
 * theo từng endpoint, tránh lộ đáp án đúng hoặc trường nội bộ khi chưa được phép.
 */
public final class ApiViews {
    private ApiViews() { }

    // Dữ liệu công khai chung (khung ApiResponse và danh sách đề)
    public interface Public { }

    // Dữ liệu chi tiết bài thi/câu hỏi khi người dùng đang làm bài (kế thừa Public)
    public interface ExamDetail extends Public { }

    // Góc nhìn đầy đủ (gồm đáp án/lời giải dùng khi admin chỉnh sửa hoặc người dùng xem lại bài)
    public interface Admin extends ExamDetail { }
}
