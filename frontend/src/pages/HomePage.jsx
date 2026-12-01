/**
 * Trang chủ (route "/"): ghép 4 khối nội dung giới thiệu, phương pháp học,
 * đề thi nổi bật và tổng quan lộ trình luyện thi TOEIC.
 */
import React from 'react';
import HeroSection from '../components/home/HeroSection';
import HomeLearningSection from '../components/home/HomeLearningSection';
import FeaturedCoursesSection from '../components/home/FeaturedCoursesSection';
import HomeStudyOverviewSection from '../components/home/HomeStudyOverviewSection';

const HomePage = () => {
  return (
    <div className="home-page">
      {/* Khối mở đầu: tiêu đề chính và nút điều hướng vào thư viện đề */}
      <HeroSection />
      {/* Khối giới thiệu các chế độ luyện thi (Full Test, Part, Dictation) */}
      <HomeLearningSection />
      {/* Khối hiển thị danh sách đề thi nổi bật lấy từ API */}
      <FeaturedCoursesSection />
      {/* Khối tổng quan tiện ích đồng hành (Lớp học, Nuna AI, thống kê) */}
      <HomeStudyOverviewSection />
    </div>
  );
};

export default HomePage;
