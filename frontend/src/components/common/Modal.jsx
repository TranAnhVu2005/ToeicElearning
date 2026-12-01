/**
 * Hộp thoại (Dialog/Modal) dùng chung trong toàn app (xác nhận nộp bài, tạo lớp, xem trước PDF, duyệt hồ sơ...).
 * Hỗ trợ đóng bằng phím Escape, bấm ra ngoài vùng backdrop, khóa cuộn trang nền khi đang mở
 * và gắn đủ thuộc tính accessibility (role="dialog", aria-modal, aria-labelledby).
 */
import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';

// Quy đổi class max-w-* của Tailwind sang giá trị px để các page truyền maxWidth kiểu nào cũng nhận đúng
const TAILWIND_MAX_WIDTH_MAP = {
  'max-w-sm': '384px',
  'max-w-md': '480px',
  'max-w-lg': '540px',
  'max-w-xl': '600px',
  'max-w-2xl': '672px',
  'max-w-3xl': '768px',
  'max-w-4xl': '896px',
  'max-w-5xl': '1024px',
};

const Modal = ({ isOpen, onClose, title, children, footer, maxWidth = '500px', className = '' }) => {
  // Tạo id duy nhất cho tiêu đề để tránh trùng lặp khi có nhiều modal trên DOM
  const titleId = useId();
  // Khi mở modal: khóa cuộn của body và lắng nghe phím Escape để đóng nhanh; cleanup trả lại trạng thái ban đầu
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const resolvedMaxWidth = TAILWIND_MAX_WIDTH_MAP[maxWidth] || maxWidth || '500px';

  return (
    <div className="modal-backdrop" onClick={onClose}>
      {/* Chặn sự kiện click nổi bọt lên backdrop để bấm bên trong hộp thoại không bị đóng nhầm */}
      <div
        className={`modal-container ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        style={{
          '--modal-max-width': resolvedMaxWidth,
          maxWidth: resolvedMaxWidth,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div className="modal-header">
          <h3 id={titleId} className="modal-title">{title}</h3>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>
        {/* Cho phép phần nội dung bên trong tự cuộn dọc nếu vượt quá 90vh */}
        <div className="modal-body" style={{ overflowY: 'auto', flex: 1 }}>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

export default Modal;
