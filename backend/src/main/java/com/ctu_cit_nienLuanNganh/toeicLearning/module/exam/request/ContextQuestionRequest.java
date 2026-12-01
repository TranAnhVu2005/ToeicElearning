package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

/**
 * Dữ liệu đầu vào cho một cụm câu hỏi (ContextQuestion) khi Admin hoặc Teacher tạo/cập nhật đề thi.
 * Mỗi cụm gắn một audio/ảnh/đoạn văn chung cùng danh sách câu hỏi con bên dưới.
 */
@Getter
@Setter
public class ContextQuestionRequest {
    private String audioUrl;
    private String imageUrl;
    private String audioPublicId;      // Public ID trên Cloudinary khi media là private authenticated
    private String imagePublicId;
    private String audioFormat;
    private String imageFormat;
    private String audioDeliveryType;  // "authenticated" nếu là media riêng đã đăng ký trong ExamMediaAsset
    private String imageDeliveryType;
    private String paragraph;          // Đoạn văn (Part 6, Part 7; Part 7 tách bài đọc bằng --- BÀI ĐỌC 2 ---)
    private String transcript;         // Lời thoại Listening dùng cho review và luyện chép chính tả
    private String translation;
    private Integer orderIndex;        // Số thứ tự câu đầu của cụm (dùng để sắp xếp thứ tự hiển thị)
    private List<QuestionRequest> questions; // Danh sách câu hỏi thuộc cụm này
}
