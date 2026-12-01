package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import lombok.Builder;
import lombok.Value;

import java.util.List;

/**
 * Kết quả thống kê sau khi giáo viên gửi lời mời tham gia lớp hàng loạt qua danh sách Gmail.
 */
@Value
@Builder
public class ClassroomInvitationResponse {
    // Tổng số email hợp lệ sau khi tách và loại trùng
    int totalProcessed;
    // Số email đã xếp lịch gửi thư mời
    int emailedCount;
    // Số học viên đã có tài khoản ROLE_USER trên hệ thống nên được duyệt thẳng vào lớp
    int autoApprovedCount;
    // Số học viên đã ở trạng thái APPROVED trước đó nên bỏ qua
    int alreadyMemberCount;
    // Cho biết server đã cấu hình SMTP Gmail để gửi thư thật hay chưa
    boolean mailConfigured;
    List<String> invitedEmails;
}
