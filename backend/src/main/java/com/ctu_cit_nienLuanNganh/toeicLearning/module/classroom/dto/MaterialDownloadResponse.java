package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto;

import java.time.Instant;

/**
 * Response trả về URL tải/xem PDF private đã ký từ Cloudinary kèm thời điểm hết hạn (mặc định 5 phút).
 */
public record MaterialDownloadResponse(String url, Instant expiresAt) { }
