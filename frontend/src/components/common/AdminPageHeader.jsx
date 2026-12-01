/**
 * Phần đầu trang (hero header) dùng chung cho các màn hình quản trị (/admin/dashboard, /admin/tests,
 * /admin/users, /admin/payments, /admin/teacher-applications).
 * Nhận tiêu đề, mô tả, cụm nút hành động bên phải (actions) và mặc định nhúng luôn AdminNavTabs ở bên dưới.
 */
import React from 'react';
import AdminNavTabs from './AdminNavTabs';
import defaultAdminBanner from '../../assets/img/courses/thuvien.jpg';

const AdminPageHeader = ({
  // Giữ prop eyebrowIcon để tương thích với các trang quản trị có truyền icon vào header
  eyebrowIcon: EyebrowIcon = null,
  title,
  description,
  actions = null,
  showTabs = true,
  bannerImage = defaultAdminBanner,
}) => {
  return (
    <header
      className="admin-editorial-hero border-b border-slate-300/90"
      style={{
        // Phủ lớp gradient sáng mờ lên ảnh nền để chữ tiêu đề đen vẫn đọc rõ
        backgroundImage: `linear-gradient(180deg, rgba(255, 255, 255, 0.76) 0%, rgba(248, 250, 252, 0.84) 68%, rgba(241, 245, 249, 0.92) 100%), url("${bannerImage}")`,
      }}
    >
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6">
          <div className="max-w-3xl">
            <h1 className="mt-2 text-3xl font-medium tracking-tight text-[#111111] sm:text-4xl">
              {title}
            </h1>
            {description && (
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex flex-wrap items-center gap-3">{actions}</div>
          )}
        </div>

        {/* Có thể ẩn thanh tab nếu màn hình con chỉ muốn dùng lại phần banner tiêu đề */}
        {showTabs && <AdminNavTabs className="border-b-0 pb-0 mb-0" />}
      </div>
    </header>
  );
};

export default AdminPageHeader;
