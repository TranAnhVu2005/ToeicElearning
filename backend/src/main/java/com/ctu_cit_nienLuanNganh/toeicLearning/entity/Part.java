package com.ctu_cit_nienLuanNganh.toeicLearning.entity;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.base.BaseCreatedUpdatedEntity;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import lombok.experimental.SuperBuilder;

import java.util.List;

/**
 * Ánh xạ bảng `part` trong MySQL — danh mục 7 phần thi chuẩn TOEIC ("Part 1" đến "Part 7").
 * Quan hệ 1-N với `context_question`: mỗi phần thi liên kết tới các cụm câu hỏi thuộc Part đó.
 */
@Entity
@Table(name = "part")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@SuperBuilder
public class Part extends BaseCreatedUpdatedEntity {
    // Tên phần thi (ví dụ: "Part 1", "Part 2"... đến "Part 7")
    @Column(name = "name_part", nullable = false)
    private String namePart;

    // Danh sách các cụm câu hỏi thuộc Part này
    @OneToMany(mappedBy = "part", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<ContextQuestion> contextQuestions;
}