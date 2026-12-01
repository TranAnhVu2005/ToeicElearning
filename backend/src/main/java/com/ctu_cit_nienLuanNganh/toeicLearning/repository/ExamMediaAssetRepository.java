package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.ExamMediaAsset;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;

import java.util.Optional;

/**
 * Truy vấn bảng theo dõi media đề thi (ExamMediaAsset) lưu publicId và nguồn/quyền sở hữu file trên Cloudinary.
 * Phục vụ dọn rác media khi cập nhật hoặc xóa đề thi/câu hỏi.
 */
public interface ExamMediaAssetRepository extends BaseRepository<ExamMediaAsset, String> {
    Optional<ExamMediaAsset> findByPublicId(String publicId);
    void deleteByPublicId(String publicId);
}
