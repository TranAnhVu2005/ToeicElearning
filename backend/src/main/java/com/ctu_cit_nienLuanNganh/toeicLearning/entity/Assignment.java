package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.LatePolicy;
import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;
import java.time.LocalDateTime;

/**
 * Ánh xạ bảng `assignment` trong MySQL — lưu bài tập giáo viên giao trong lớp học.
 * Quan hệ khóa ngoại: thuộc 1 `classroom` (`class_id`), có thể gắn tới 1 đề thi `test` (`test_id`)
 * hoặc 1 tệp đề PDF đính kèm `material` (`material_id`), hoặc đường dẫn ngoài (`external_file_url`).
 */
@Entity
@Table(name = "assignment")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Assignment extends BaseCreatedUpdatedEntity {
    // Tiêu đề bài tập hiển thị trên Bảng tin và tab Bài tập
    @Column(name = "title", nullable = false)
    private String title;

    // Hướng dẫn làm bài do giáo viên nhập
    @Column(name = "instructions", columnDefinition = "TEXT")
    private String instructions;

    // Hạn chót nộp bài theo múi giờ nghiệp vụ (Asia/Ho_Chi_Minh)
    @Column(name = "deadline", nullable = false)
    private LocalDateTime deadline;

    // Chính sách xử lý nộp trễ (lưu tên enum LatePolicy: cho phép nộp trễ hoặc chặn sau hạn)
    @Enumerated(EnumType.STRING)
    @Column(name = "late_policy", length = 32)
    private LatePolicy latePolicy;

    // Cờ kích hoạt bài tập (ẩn/xóa mềm bài tập khi false)
    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    // Lớp học sở hữu bài tập này
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "class_id", nullable = false)
    private Classroom classroom;

    // Đề thi TOEIC gắn với bài tập (nếu giáo viên giao dạng làm đề trực tuyến)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "test_id")
    private Test test;

    // Tệp PDF đề bài đính kèm trực tiếp cho bài tập (bản ghi Material có assignmentAttachment = true)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "material_id")
    private Material material;

    // Đường dẫn tài liệu bên ngoài (nếu giáo viên gắn link ngoài thay cho đề thi/PDF)
    @Column(name = "external_file_url")
    private String externalFileUrl;
}
