package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Part;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;

import java.util.Optional;

/**
 * Truy vấn danh mục 7 Part của đề thi TOEIC ("Part 1" .. "Part 7").
 * Chủ yếu dùng để ánh xạ tên Part sang entity Part khi tạo đề hoặc lọc luyện tập theo Part.
 */
public interface PartRepository extends BaseRepository<Part, String> {
    Optional<Part> findByNamePart(String namePart);
}
