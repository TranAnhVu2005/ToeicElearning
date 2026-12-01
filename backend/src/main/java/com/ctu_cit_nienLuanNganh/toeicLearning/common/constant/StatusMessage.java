package com.ctu_cit_nienLuanNganh.toeicLearning.common.constant;

/**
 * Các hằng số trạng thái phản hồi dùng chung trong ứng dụng.
 */
public class StatusMessage {
    // Chặn khởi tạo đối tượng vì chỉ dùng các hằng số static
    private StatusMessage() {}

    public static final String SUCCESS = "SUCCESS";
    public static final String ERROR = "ERROR";
    public static final String NOT_FOUND = "NOT_FOUND";
    public static final String PENDING = "PENDING";
}
