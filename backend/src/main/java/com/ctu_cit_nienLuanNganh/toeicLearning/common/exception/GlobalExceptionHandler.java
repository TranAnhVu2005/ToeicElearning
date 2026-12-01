package com.ctu_cit_nienLuanNganh.toeicLearning.common.exception;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.ErrorCode;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiResponse;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import tools.jackson.databind.exc.InvalidFormatException;
import org.springframework.security.access.AccessDeniedException;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

/**
 * Bộ xử lý ngoại lệ tập trung cho toàn bộ tầng REST controller.
 * Mọi exception phát sinh trong quá trình xử lý request đều được gom về đây để quy chuẩn thành
 * {@link ApiResponse} cùng HTTP status tương ứng, tránh rò rỉ stack trace về client.
 */
@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    // Xử lý lỗi nghiệp vụ chủ động ném ra từ service qua AppException
    @ExceptionHandler(AppException.class)
    public ResponseEntity<ApiResponse<Void>> handleAppException(AppException ex)
    {
        ErrorCode errorCode = ex.getErrorCode();
        return ResponseEntity
                .status(errorCode.getStatusCode())
                .body(ApiResponse.error(errorCode.getCode(), errorCode.getMessage()));
    }

    // Xử lý lỗi validate @Valid trên RequestBody/ModelAttribute, gom chi tiết từng field vào Map<field, message>
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Map<String, String>>> handleValidationException(MethodArgumentNotValidException ex)
    {
        Map<String, String> errors = new HashMap<>();
        for(FieldError fieldError: ex.getBindingResult().getFieldErrors())
        {
            errors.put(fieldError.getField(), fieldError.getDefaultMessage());
        }
        ErrorCode errorCode = ErrorCode.VALIDATION_ERROR;
        return ResponseEntity
                .status(errorCode.getStatusCode())
                .body(ApiResponse.error(errorCode.getCode(), errorCode.getMessage(), errors));
    }

    // Xử lý lỗi thiếu part multipart, sai tham số sort/property JPA hoặc vi phạm ràng buộc trên RequestParam/PathVariable
    @ExceptionHandler({ConstraintViolationException.class, PropertyReferenceException.class, MissingServletRequestPartException.class})
    public ResponseEntity<ApiResponse<Void>> handleConstraintViolationException(Exception ex)
    {
        ErrorCode errorCode = ErrorCode.VALIDATION_ERROR;
        return ResponseEntity.status(errorCode.getStatusCode())
                .body(ApiResponse.error(errorCode.getCode(), errorCode.getMessage()));
    }

    // Xử lý khi kích thước file hoặc request multipart vượt ngưỡng cấu hình của Spring Boot (HTTP 413)
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiResponse<Void>> handleMaxUploadSizeExceeded(MaxUploadSizeExceededException ex)
    {
        ErrorCode errorCode = ErrorCode.VALIDATION_ERROR;
        return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
                .body(ApiResponse.error(errorCode.getCode(), "Dung lượng tệp tải lên vượt quá giới hạn hệ thống cho phép."));
    }

    // Xử lý khi client gọi nhầm đường dẫn không tồn tại (404)
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ApiResponse<String>>handleResourceNotFoundException(NoResourceFoundException ex)
    {
        ErrorCode errorCode = ErrorCode.RESOURCE_NOT_FOUND;
        return ResponseEntity.status(errorCode.getStatusCode())
                .body(ApiResponse.error(errorCode.getCode(), errorCode.getMessage() + " tại " + ex.getResourcePath()));
    }

    // Xử lý lỗi phân quyền từ @PreAuthorize ở controller (ngoài SecurityFilterChain)
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDeniedException(AccessDeniedException ex)
    {
        ErrorCode errorCode = ErrorCode.UNAUTHORIZED;
        return ResponseEntity.status(errorCode.getStatusCode())
                .body(ApiResponse.error(errorCode.getCode(), errorCode.getMessage()));
    }

    // Xử lý lỗi JSON sai cú pháp hoặc truyền giá trị Enum không hợp lệ; riêng lỗi Enum sẽ liệt kê các giá trị đúng
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handleHttpMessageNotReadableException(HttpMessageNotReadableException ex)
    {
        ErrorCode errorCode = ErrorCode.REQUEST_BODY_MALFORMED;
        String message = errorCode.getMessage();
        if(ex.getCause() instanceof InvalidFormatException ife)
        {
            String validValues = Arrays.toString(ife.getTargetType().getEnumConstants());
            message = "Trạng thái không hợp lệ! Chỉ chấp nhận các giá trị: " + validValues;
        }
        return ResponseEntity.status(errorCode.getStatusCode())
                .body(ApiResponse.error(errorCode.getCode(),message));
    }

    // Xử lý lỗi trùng khóa duy nhất hoặc vi phạm ràng buộc khóa ngoại dưới tầng DB (409 Conflict)
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleDataIntergrityViolation(DataIntegrityViolationException ex)
    {
        ErrorCode errorCode = ErrorCode.DATA_INTEGRITY_VIOLATION;
        return ResponseEntity.status(errorCode.getStatusCode())
                .body(ApiResponse.error(errorCode.getCode(), errorCode.getMessage()));
    }

    // Bắt mọi lỗi hệ thống chưa lường trước để ghi log server và trả mã 9999 an toàn cho client
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleAllException(Exception ex){
        log.error("Unhandled Exception: ", ex);
        ErrorCode errorCode = ErrorCode.UNCATEGORIZED_EXCEPTION;
        return ResponseEntity.status(errorCode.getStatusCode())
                .body(ApiResponse.error(errorCode.getCode(), errorCode.getMessage()));
    }


}
