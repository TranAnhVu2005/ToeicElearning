package com.ctu_cit_nienLuanNganh.toeicLearning.common.exception;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import lombok.Getter;

/**
 * Exception nghiệp vụ dùng chung trong toàn bộ các service.
 * Khi ném {@code new AppException(ErrorCode.XXX)}, {@link GlobalExceptionHandler} sẽ bắt lại
 * và trả về đúng mã lỗi, thông điệp tiếng Việt cùng HTTP status khai báo trong {@link ErrorCode}.
 */
@Getter
public class AppException extends RuntimeException{
    // Mã lỗi nghiệp vụ gắn kèm exception
    private final ErrorCode errorCode;

    public AppException(ErrorCode errorCode)
    {
        super(errorCode.getMessage()); // Truyền thông điệp lỗi vào RuntimeException để log khi cần
        this.errorCode = errorCode;
    }
}
