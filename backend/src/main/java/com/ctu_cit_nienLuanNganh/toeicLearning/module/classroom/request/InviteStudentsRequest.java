package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

/**
 * Payload giáo viên gửi danh sách Gmail để mời học viên tham gia lớp học.
 */
@Data
public class InviteStudentsRequest {
    // Danh sách chuỗi email (service sẽ tách tiếp theo dấu phẩy/xuống dòng và chuẩn hóa chữ thường)
    @NotEmpty(message = "Vui lòng nhập ít nhất một địa chỉ Gmail")
    @Size(max = 100, message = "Tối đa 100 địa chỉ Gmail mỗi lần mời")
    private List<String> emails;

    // Lời nhắn cá nhân của giáo viên đính kèm trong email mời và thông báo in-app
    @Size(max = 1000, message = "Lời nhắn tối đa 1000 ký tự")
    private String message;
}
