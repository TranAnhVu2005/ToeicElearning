package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import java.time.LocalDateTime;

/**
 * Thông tin metadata của tài liệu PDF trong lớp trả về cho giáo viên và học viên APPROVED.
 * Không trả URL lưu trữ trực tiếp để ép client đi qua endpoint preview/download có kiểm tra quyền.
 */
public record MaterialResponse(
        String id,
        String title,
        String originalFileName,
        Long sizeBytes,
        String contentType,
        LocalDateTime createdAt,
        String uploadedByName,
        // Cờ báo tài liệu có đủ metadata Cloudinary để tạo link tải/xem trước hay không
        boolean downloadable
) { }
