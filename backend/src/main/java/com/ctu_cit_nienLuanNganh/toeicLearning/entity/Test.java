package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TestStatus;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import com.fasterxml.jackson.annotation.JsonView;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiViews;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.util.List;
import java.math.BigDecimal;

/**
 * Ánh xạ bảng `test` trong MySQL — đại diện cho một đề thi TOEIC (có thể là đề hệ thống hoặc đề riêng của lớp học).
 * Quan hệ khóa ngoại: `classroom_id` -> `classroom` và `owner_teacher_id` -> `user` (cả hai đều null nếu là đề hệ thống công khai/VIP).
 * Chú ý `@JsonView`: thông tin cơ bản dùng `Public`, danh sách cụm câu hỏi `contextQuestions` chỉ xuất từ `ExamDetail`/`Admin`.
 * Hai trường `classroom` và `ownerTeacher` gắn `@JsonIgnore` để tránh lộ đồ thị object lazy khi serialize.
 */
@Entity
@Table(name = "test")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Test extends BaseCreatedUpdatedEntity {
    // Tên bộ đề thi hiển thị trên danh mục và phòng thi
    @Column(name = "title_test", nullable = false)
    @JsonView(ApiViews.Public.class)
    private String titleTest;

    // URL ảnh bìa đề thi (ảnh công khai trên Cloudinary để hiển thị thẻ đề trong catalog)
    @Column(name = "cover_image_url", length = 2048)
    @JsonView(ApiViews.Public.class)
    private String coverImageUrl;

    // Trạng thái xuất bản: DRAFT (nháp/lưu trữ) hoặc PUBLISHED (hiển thị cho học viên làm bài)
    @Enumerated(EnumType.STRING) // Lưu tên enum dạng chuỗi thay vì số thứ tự để tránh lệch khi thêm trạng thái mới
    @Column(name = "status", length = 20)
    @Builder.Default // Giữ giá trị mặc định DRAFT khi khởi tạo bằng SuperBuilder
    @JsonView(ApiViews.Public.class)
    private TestStatus status = TestStatus.DRAFT;

    // Cờ đánh dấu đề VIP trả phí (chỉ áp dụng cho đề hệ thống, đề riêng của lớp không bán VIP)
    @Builder.Default
    @JsonView(ApiViews.Public.class)
    @Column(name = "is_vip", nullable = false)
    private Boolean isVip = false;

    // Giá bán đề VIP tính bằng VND do Admin cấu hình (server tra trực tiếp từ DB khi checkout PayOS)
    @JsonView(ApiViews.Public.class)
    @Column(name = "vip_price_vnd", precision = 10, scale = 0)
    private BigDecimal vipPriceVnd;

    // Lớp học sở hữu đề riêng (null = đề hệ thống hiển thị ở catalog chung; khác null = đề nội bộ lớp học)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "classroom_id")
    @JsonIgnore
    private Classroom classroom;

    // Giáo viên tạo đề riêng cho lớp (null với đề hệ thống do Admin quản lý)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_teacher_id")
    @JsonIgnore
    private User ownerTeacher;

    // Trường tạm không lưu DB để trả ID lớp học ra JSON ở JsonView Public khi cần phân biệt đề lớp
    @Transient
    @JsonView(ApiViews.Public.class)
    private String classroomId;

    // Danh sách các cụm câu hỏi của đề thi, sắp theo orderIndex tăng dần; xóa Test sẽ xóa luôn ContextQuestion con
    @OneToMany(mappedBy = "test", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonView({ApiViews.ExamDetail.class, ApiViews.Admin.class})
    @OrderBy("orderIndex ASC")
    private List<ContextQuestion> contextQuestions;
}
