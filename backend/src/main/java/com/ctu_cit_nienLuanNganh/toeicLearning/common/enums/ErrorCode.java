package com.ctu_cit_nienLuanNganh.toeicLearning.common.enums;

import lombok.Getter;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;

/**
 * Bảng mã lỗi tập trung của toàn hệ thống.
 * Các tầng service ném {@link com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.AppException}
 * kèm enum này để {@link com.ctu_cit_nienLuanNganh.toeicLearning.common.exception.GlobalExceptionHandler}
 * ánh xạ ra đúng HTTP status và mã số {@code code} trong {@code ApiResponse}.
 */
@Getter
public enum ErrorCode {
    // 1000 - 1999: Lỗi chung / Validation / Định dạng request
    INVALID_KEY(1001, "Yêu cầu không hợp lệ", HttpStatus.BAD_REQUEST),
    VALIDATION_ERROR(1002, "Dữ liệu gửi lên không hợp lệ", HttpStatus.BAD_REQUEST),
    RESOURCE_NOT_FOUND(1003, "Không tìm thấy tài nguyên yêu cầu", HttpStatus.NOT_FOUND),
    DATA_INTEGRITY_VIOLATION(1004, "Dữ liệu đã tồn tại trên hệ thống hoặc vi phạm ràng buộc dữ liệu", HttpStatus.CONFLICT),
    REQUEST_BODY_MALFORMED(1005, "Định dạng JSON gửi lên không hợp lệ", HttpStatus.BAD_REQUEST),
    ROLE_NOT_FOUND(1006, "Cấu hình sai, chưa có vai trò là user tôi thiểu trong database", HttpStatus.BAD_REQUEST),
    PART_NOT_FOUND(1007, "Chọn part không đúng chuẩn hoặc không tồn tại part này trong format hiện tại của IIG", HttpStatus.BAD_REQUEST),

    // 2000 - 2999: Lỗi Xác thực, Tài khoản, Thanh toán, Cấu hình lưu trữ
    UNAUTHENTICATED(2001, "Bạn chưa đăng nhập hoặc phiên đăng nhập đã hết hạn", HttpStatus.UNAUTHORIZED),
    UNAUTHORIZED(2002, "Bạn không có quyền truy cập chức năng này", HttpStatus.FORBIDDEN),
    USER_NOT_EXISTED(2003, "Người dùng không tồn tại", HttpStatus.NOT_FOUND),
    EMAIL_ALREADY_EXISTS(2004, "Email này đã được sử dụng trên hệ thống", HttpStatus.BAD_REQUEST),
    PHONE_ALREADY_EXISTS(2005, "Số điện thoại này đã được sử dụng trên hệ thống", HttpStatus.BAD_REQUEST),
    INVALID_CREDENTIALS(2006, "Email/Số điện thoại hoặc mật khẩu không chính xác", HttpStatus.BAD_REQUEST),
    OLD_PASSWORD_INCORRECT(2007, "Mật khẩu cũ không chính xác",HttpStatus.BAD_REQUEST),
    NEW_PASSWORD_SAME_AS_OLD(2008, "Mật khẩu mới không được trùng với mật khẩu cũ", HttpStatus.BAD_REQUEST),
    USER_ACCOUNT_LOCKED(2009, "Tài khoản của bạn đã bị khóa, vui lòng liên hệ quản trị viên", HttpStatus.FORBIDDEN),
    CANNOT_LOCK_CURRENT_USER(2010, "Quản trị viên không thể tự khóa tài khoản của chính mình", HttpStatus.BAD_REQUEST),
    PAYMENT_NOT_CONFIGURED(2011, "Thanh toán trực tuyến chưa được cấu hình", HttpStatus.SERVICE_UNAVAILABLE),
    TEACHER_APPLICATION_CONFLICT(2012, "Hồ sơ đăng ký giáo viên hiện không thể thực hiện thao tác này", HttpStatus.CONFLICT),
    PAYMENT_RECONCILIATION_REQUIRED(2013, "Giao dịch đã hết hạn nhưng chưa có kết quả xác nhận; cần đối soát trước khi tạo giao dịch mới", HttpStatus.CONFLICT),
    LOCAL_PASSWORD_NOT_SET(2014, "Tài khoản này chưa có mật khẩu đăng nhập cục bộ để thay đổi", HttpStatus.BAD_REQUEST),
    LOCAL_PASSWORD_ALREADY_SET(2015, "Tài khoản đã có mật khẩu cục bộ; hãy dùng chức năng đổi mật khẩu", HttpStatus.CONFLICT),
    AUTH_RATE_LIMITED(2016, "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.", HttpStatus.TOO_MANY_REQUESTS),
    MEDIA_STORAGE_NOT_CONFIGURED(2017, "Dịch vụ lưu trữ tệp chưa được cấu hình đầy đủ. Vui lòng kiểm tra cấu hình Cloudinary của máy chủ.", HttpStatus.SERVICE_UNAVAILABLE),

    // 3000 - 3999: Nghiệp vụ TOEIC, Media, Lớp học, Bình luận và Trợ lý AI
    TEST_NOT_FOUND(3001, "Không tìm thấy bài thi yêu cầu", HttpStatus.NOT_FOUND),
    QUESTION_NOT_FOUND(3002, "Không tìm thấy câu hỏi yêu cầu", HttpStatus.NOT_FOUND),
    FILE_NOT_FOUND(3003, "Không tìm thấy file", HttpStatus.NOT_FOUND),
    FILE_UPLOAD_FAILED(3004, "Tải file lên hệ thống thất bại", HttpStatus.INTERNAL_SERVER_ERROR),
    TEST_RESULT_NOT_FOUND(3005, "Không tìm thấy kết quả làm bài thi", HttpStatus.NOT_FOUND),
    TEST_CONTENT_INVALID(3006, "Đề thi chưa đạt yêu cầu nội dung để xuất bản", HttpStatus.BAD_REQUEST),
    TEST_ACCESS_REQUIRED(3007, "Bạn chưa có quyền truy cập đề thi này", HttpStatus.FORBIDDEN),
    TEST_ALREADY_OWNED(3008, "Bạn đã có quyền truy cập đề thi này", HttpStatus.CONFLICT),
    CLASSROOM_STORAGE_QUOTA_EXCEEDED(3009, "Lớp đã đạt giới hạn dung lượng tài liệu.", HttpStatus.CONTENT_TOO_LARGE),
    TEST_HAS_HISTORY(3010, "Đề đã có lượt làm, giao dịch hoặc bài tập liên quan; chỉ được sửa tên, ảnh bìa hoặc trạng thái để bảo toàn lịch sử.", HttpStatus.CONFLICT),
    COMMENT_NOT_FOUND(3015, "Không tìm thấy bình luận yêu cầu", HttpStatus.NOT_FOUND),
    COMMENT_ACTION_FORBIDDEN(3016, "Bạn không có quyền thao tác trên bình luận này", HttpStatus.FORBIDDEN),
    AI_VOICE_INVALID_AUDIO(3017, "Tệp ghi âm không hợp lệ hoặc vượt quá dung lượng cho phép (tối đa 4 MB).", HttpStatus.BAD_REQUEST),
    AI_VOICE_UNAVAILABLE(3018, "Dịch vụ nghe hiểu giọng nói AI hiện không khả dụng. Vui lòng thử lại sau hoặc chuyển sang nhận diện nhanh / nhập chữ.", HttpStatus.SERVICE_UNAVAILABLE),

    // 9999: Lỗi hệ thống chưa phân loại (fallback cuối cùng ở GlobalExceptionHandler)
    UNCATEGORIZED_EXCEPTION(9999, "Lỗi hệ thống không xác định", HttpStatus.INTERNAL_SERVER_ERROR);

    // Mã lỗi nghiệp vụ trả trong trường code của ApiResponse
    private final int code;
    // Thông báo lỗi tiếng Việt hiển thị cho người dùng
    private final String message;
    // HTTP status tương ứng trả về cho client
    private final HttpStatusCode statusCode;

    ErrorCode(int code, String message, HttpStatusCode statusCode)
    {
        this.code = code;
        this.message = message;
        this.statusCode = statusCode;
    }
}
