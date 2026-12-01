/**
 * ErrorBoundary bọc ngoài cây route trong App.jsx để bắt các lỗi runtime phát sinh lúc render
 * ở bất kỳ component con nào (ví dụ lỗi dữ liệu null, chunk lazy load lỗi...).
 * Thay vì để React sập thành trang trắng, component chuyển sang hiển thị màn hình báo lỗi có nút tải lại hoặc về trang chủ.
 * Lưu ý: Bắt buộc phải viết bằng class component vì React chưa hỗ trợ getDerivedStateFromError cho function component.
 */
import React from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  // React tự gọi lifecycle này ngay khi có lỗi render ở cây con để bật trạng thái fallback UI
  static getDerivedStateFromError() {
    return { hasError: true };
  }

  // Reload toàn trang để nạp lại bundle và state sạch từ đầu
  handleReload = () => {
    window.location.reload();
  };

  // Dùng window.location.href thay vì navigate() vì bản thân Router bên trong có thể đang bị lỗi
  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '70vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
            background: 'var(--neo-paper, #F1F1F1)',
            fontFamily: 'Gelasio, Georgia, serif',
          }}
        >
          <div
            style={{
              maxWidth: '600px',
              width: '100%',
              background: '#ffffff',
              border: '1px solid #D1D5DB',
              borderRadius: '2px',
              padding: '2.5rem',
              boxShadow: 'none',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                background: '#FEE2E2',
                color: '#DC2626',
                border: '1px solid #FECACA',
                borderRadius: '2px',
                boxShadow: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <AlertTriangle size={32} />
            </div>

            <h2 style={{ fontSize: '1.5rem', fontWeight: '900', color: '#111111', marginBottom: '0.75rem' }}>
              Đã xảy ra lỗi khi tải trang
            </h2>

            <p style={{ color: '#444444', fontSize: '0.95rem', fontWeight: '600', marginBottom: '1.75rem', lineHeight: 1.6 }}>
              Trang hiện tại gặp sự cố ngoài ý muốn. Bạn vui lòng tải lại trang hoặc quay về trang chủ để tiếp tục.
            </p>

            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                onClick={this.handleReload}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #1D4ED8',
                  borderRadius: '2px',
                  background: '#1D4ED8',
                  color: '#ffffff',
                  fontWeight: '600',
                  boxShadow: 'none',
                  cursor: 'pointer',
                  transition: 'transform 0.1s, box-shadow 0.1s',
                }}
              >
                <RefreshCw size={18} />
                Tải lại trang
              </button>

              <button
                onClick={this.handleGoHome}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  padding: '0.75rem 1.5rem',
                  border: '1px solid #D1D5DB',
                  borderRadius: '2px',
                  background: '#ffffff',
                  color: '#111111',
                  fontWeight: '600',
                  boxShadow: 'none',
                  cursor: 'pointer',
                  transition: 'transform 0.1s, box-shadow 0.1s',
                }}
              >
                <Home size={18} />
                Về Trang Chủ
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
