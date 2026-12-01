/**
 * Component hiển thị ảnh đại diện người dùng (dùng ở Navbar, Hồ sơ cá nhân, Lớp học...).
 * Nếu chưa có URL ảnh hoặc ảnh tải lỗi (onError), tự chuyển sang icon User mặc định để không bị khung ảnh vỡ.
 */
import React, { useState } from 'react';
import { User } from 'lucide-react';

const UserAvatar = ({ src, alt = '', className = '' }) => {
  // Khi ảnh tải lỗi từ URL ngoài/Cloudinary thì chuyển cờ failed sang true để hiện icon thay thế
  const [failed, setFailed] = useState(false);
  const imageUrl = typeof src === 'string' ? src.trim() : '';

  if (!imageUrl || failed) {
    return (
      <span
        className={`${className} inline-flex shrink-0 items-center justify-center bg-[#F1F0ED] text-[#625B6D]`}
        // Chỉ gắn role="img" khi có alt mô tả; nếu để trống xem như ảnh trang trí (aria-hidden)
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : 'true'}
      >
        <User size={18} aria-hidden="true" />
      </span>
    );
  }

  return <img src={imageUrl} alt={alt} className={className} onError={() => setFailed(true)} />;
};

export default UserAvatar;
