package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonView;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiViews;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import org.hibernate.Hibernate;

import java.util.List;

/**
 * Ánh xạ bảng `context_question` trong MySQL — đại diện cho một cụm ngữ cảnh (đoạn hội thoại, bài nói, đoạn văn hoặc ảnh+audio Part 1/2).
 * Quan hệ khóa ngoại: thuộc 1 đề thi `test` (`test_id`) và 1 phần thi `part` (`part_id`), chứa danh sách `Question` sắp xếp theo `questionNumber`.
 * Dùng `@JsonIgnore` trên `test` và `part` để tránh vòng lặp vô hạn khi serialize JSON, đồng thời tách `@JsonView` giữa `ExamDetail` (khi thí sinh làm bài) và `Admin` (chỉ Admin/Builder mới thấy transcript, translation và Cloudinary public_id).
 */
@Entity
@Table(name = "context_question")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class ContextQuestion extends BaseCreatedUpdatedEntity {
    // URL audio (link public cũ hoặc signed URL tạm do server gắn vào khi trả API)
    @Column(name = "audio_url")
    @JsonView(ApiViews.ExamDetail.class)
    private String audioUrl;

    // URL hình ảnh đính kèm cụm câu hỏi (thường dùng ở Part 1, Part 3, Part 4)
    @Column(name = "image_url")
    @JsonView(ApiViews.ExamDetail.class)
    private String imageUrl;

    // Public ID file audio trên Cloudinary (chỉ lộ trong JsonView Admin để quản trị/ký URL)
    @Column(name = "audio_public_id", length = 512)
    @JsonView(ApiViews.Admin.class)
    private String audioPublicId;

    // Public ID file ảnh trên Cloudinary (chỉ lộ trong JsonView Admin)
    @Column(name = "image_public_id", length = 512)
    @JsonView(ApiViews.Admin.class)
    private String imagePublicId;

    // Định dạng file audio (ví dụ: mp3)
    @Column(name = "audio_format", length = 16)
    @JsonView(ApiViews.Admin.class)
    private String audioFormat;

    // Định dạng file ảnh (ví dụ: png, jpg)
    @Column(name = "image_format", length = 16)
    @JsonView(ApiViews.Admin.class)
    private String imageFormat;

    // Kiểu phân phối audio trên Cloudinary (upload / authenticated / private)
    @Column(name = "audio_delivery_type", length = 16)
    @JsonView(ApiViews.Admin.class)
    private String audioDeliveryType;

    // Kiểu phân phối ảnh trên Cloudinary (upload / authenticated / private)
    @Column(name = "image_delivery_type", length = 16)
    @JsonView(ApiViews.Admin.class)
    private String imageDeliveryType;

    // Nội dung đoạn đọc Part 6/7 (với bài đôi/ba Part 7 dùng dấu phân tách --- BÀI ĐỌC 2 --- / --- BÀI ĐỌC 3 ---)
    @Column(name = "paragraph", columnDefinition = "TEXT")
    @JsonView(ApiViews.ExamDetail.class)
    private String paragraph;

    // Lời thoại/chính tả của phần nghe (ẩn khỏi payload đang làm bài, chỉ hiện ở JsonView Admin hoặc khi review/dictation)
    @Column(name = "transcript", columnDefinition = "TEXT")
    @JsonView(ApiViews.Admin.class)
    private String transcript;

    // Bản dịch tiếng Việt của đoạn nghe/đoạn văn (chỉ lộ ở JsonView Admin hoặc API review)
    @Column(name = "translation", columnDefinition = "TEXT")
    @JsonView(ApiViews.Admin.class)
    private String translation;

    // Đề thi chứa cụm ngữ cảnh này (@JsonIgnore để tránh đệ quy vô hạn khi serialize từ Test)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_id")
    @JsonIgnore // Cắt đứt vòng lặp serialize quay ngược về Test
    private Test test;

    // Phần thi TOEIC (Part 1..7) của cụm ngữ cảnh này (@JsonIgnore, frontend đọc qua getPartNumber())
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "part_id")
    @JsonIgnore
    private Part part;

    // Số thứ tự câu đầu tiên trong cụm để sắp xếp đúng vị trí các cụm trong đề thi
    @Column(name = "order_index")
    @Builder.Default
    @JsonView(ApiViews.ExamDetail.class)
    private Integer orderIndex = 0;

    // Danh sách câu hỏi con thuộc cụm ngữ cảnh, luôn sắp theo questionNumber tăng dần
    @OneToMany(mappedBy = "contextQuestion", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("questionNumber ASC")
    @JsonView(ApiViews.ExamDetail.class)
    private List<Question> questions;

    /**
     * Xuất trường `partNumber` (1..7) ra JSON để frontend builder và màn hình thi xác định nhanh cụm thuộc Part nào
     * mà không phải serialize cả đối tượng lazy `part`. Nếu `part` chưa được Hibernate khởi tạo thì suy ra từ số câu.
     */
    @JsonProperty("partNumber")
    @JsonView(ApiViews.ExamDetail.class)
    public Integer getPartNumber() {
        if (part != null && Hibernate.isInitialized(part) && part.getNamePart() != null) {
            String digits = part.getNamePart().replaceAll("\\D+", "");
            if (!digits.isEmpty()) {
                try {
                    return Integer.parseInt(digits);
                } catch (NumberFormatException ignored) {
                }
            }
        }
        Integer refNum = (orderIndex != null && orderIndex > 0) ? orderIndex : null;
        if (refNum == null && questions != null && Hibernate.isInitialized(questions) && !questions.isEmpty()) {
            Question firstQuestion = questions.get(0);
            if (firstQuestion != null && firstQuestion.getQuestionNumber() != null && firstQuestion.getQuestionNumber() > 0) {
                refNum = firstQuestion.getQuestionNumber();
            }
        }
        if (refNum != null && refNum > 0) {
            if (refNum <= 6) return 1;
            if (refNum <= 31) return 2;
            if (refNum <= 70) return 3;
            if (refNum <= 100) return 4;
            if (refNum <= 130) return 5;
            if (refNum <= 146) return 6;
            return 7;
        }
        return null;
    }
}
