package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedEntity;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

/**
 * Ánh xạ bảng `material` trong MySQL — lưu tài liệu PDF private trong lớp học hoặc tệp đề PDF đính kèm bài tập.
 * Quan hệ khóa ngoại: `class_id` trỏ tới `classroom`, `uploaded_by_id` trỏ tới `user`.
 * Cờ `assignmentAttachment` dùng để tách biệt PDF tải lên từ form giao bài tập khỏi danh sách Tài liệu học tập chung của lớp.
 */
@Entity
@Table(name = "material")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Material extends BaseCreatedEntity {
    // Tiêu đề hiển thị của tài liệu PDF
    @Column(name = "title", nullable = false)
    private String title;

    // URL nội bộ/private trên storage (API lớp học không trả thẳng URL này mà chỉ cấp link xem trước/tải có chữ ký)
    @Column(name = "file_url", nullable = false, length = 1000)
    private String fileUrl;

    // Public ID trên Cloudinary để tạo signed URL và xóa asset trên Cloudinary khi giáo viên xóa tài liệu
    @Column(name = "cloudinary_public_id", length = 512)
    private String cloudinaryPublicId;

    // Định dạng tệp (pdf)
    @Column(name = "file_format", length = 20)
    private String fileFormat;

    // Tên tệp gốc đã sanitize an toàn để hiển thị và gắn vào header tải xuống
    @Column(name = "original_file_name", length = 180)
    private String originalFileName;

    // MIME type do server kiểm tra từ nội dung thực tế của tệp (application/pdf)
    @Column(name = "content_type", length = 100)
    private String contentType;

    // Dung lượng tệp theo byte, dùng để tính quota lưu trữ của lớp học (mặc định 512 MiB/lớp)
    @Column(name = "size_bytes")
    private Long sizeBytes;

    // Cờ bật/ẩn tài liệu (tài liệu ẩn vẫn được tính vào dung lượng quota của lớp nếu chưa xóa hẳn)
    @Builder.Default
    @Column(name = "is_active", nullable = false, columnDefinition = "boolean default true")
    private Boolean active = true;

    // Cờ phân biệt PDF đính kèm riêng cho Assignment (true) với tài liệu chung của lớp (false), tránh hiện trùng ở mục Tài liệu
    @Builder.Default
    @Column(name = "assignment_attachment", nullable = false, columnDefinition = "boolean default false")
    private Boolean assignmentAttachment = false;

    // Người tải tệp lên (giáo viên chủ lớp)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "uploaded_by_id")
    private User uploadedBy;

    // Lớp học chứa tài liệu này
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "class_id", nullable = false)
    private Classroom classroom;
}
