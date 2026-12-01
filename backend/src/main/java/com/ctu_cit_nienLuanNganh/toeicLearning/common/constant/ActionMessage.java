package com.ctu_cit_nienLuanNganh.toeicLearning.common.constant;

/**
 * Tập hợp các hằng số tên hành động CRUD dùng chung khi cần ghi nhận hoặc trả thông điệp thống nhất.
 */
public class ActionMessage {
    // Chặn khởi tạo đối tượng từ lớp tiện ích chỉ chứa hằng số
    private ActionMessage() {}

    public static final String GET = "GET";
    public static final String POST = "POST";
    public static final String UPDATE = "UPDATE";
    public static final String DELETE = "DELETE";
}
