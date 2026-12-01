/**
 * Hộp thông báo phản hồi nhanh (toast) dùng chung trên các trang sau khi thao tác API (lưu bài, xóa, báo lỗi...).
 * Tự chọn icon, nhãn kicker và mức ưu tiên đọc màn hình (role="alert" cho lỗi, "status" cho thông tin thường).
 */
import React from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

// Ánh xạ 4 trạng thái thông báo sang nhãn tiếng Việt và icon tương ứng
const TOAST_META = {
  success: {
    label: 'Thành công',
    icon: CheckCircle2,
  },
  error: {
    label: 'Thông báo lỗi',
    icon: AlertCircle,
  },
  warning: {
    label: 'Cảnh báo',
    icon: AlertTriangle,
  },
  info: {
    label: 'Thông báo',
    icon: Info,
  },
};

const Toast = ({ type = 'info', message, onClose }) => {
  if (!message) return null;

  // Nếu caller truyền type không nằm trong danh sách thì lùi về 'info' để không lỗi khi lấy icon
  const normalizedType = TOAST_META[type] ? type : 'info';
  const { label, icon: IconComponent } = TOAST_META[normalizedType];

  return (
    <div
      className={`toast toast-${normalizedType}`}
      // Thông báo lỗi dùng role="alert" (assertive) để trình đọc màn hình báo ngay, còn lại dùng status (polite)
      role={normalizedType === 'error' ? 'alert' : 'status'}
      aria-live={normalizedType === 'error' ? 'assertive' : 'polite'}
    >
      <div className="toast-icon" aria-hidden="true">
        <IconComponent size={19} strokeWidth={2.1} />
      </div>
      <div className="toast-body">
        <span className="toast-kicker">{label}</span>
        <div className="toast-message">{message}</div>
      </div>
      {onClose && (
        <button
          type="button"
          className="toast-close"
          onClick={onClose}
          aria-label="Đóng thông báo"
        >
          <X size={16} strokeWidth={2} />
        </button>
      )}
    </div>
  );
};

export default Toast;
