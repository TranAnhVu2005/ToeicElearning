/**
 * Lớp bảo vệ điều hướng phía Frontend (bọc các route cần đăng nhập hoặc cần quyền quản trị trong App.jsx).
 * Đọc trạng thái đăng nhập từ AuthContext:
 * - Đang tải thông tin phiên (loading): hiện spinner chờ để không bị nhấp nháy chuyển hướng về /login oan.
 * - Chưa có token hoặc user: đẩy về /login và lưu lại vị trí cũ (state.from) để đăng nhập xong quay lại đúng trang.
 * - Thiếu quyền admin (requireAdmin) hoặc quyền quản lý đề (requireStaff): đẩy về trang chủ '/'.
 * Lưu ý bảo mật: Component này chỉ giúp điều hướng UI thuận tiện, mọi kiểm tra quyền thật và xác thực JWT
 * đều phải do Backend thực thi ở từng API endpoint (người dùng hoàn toàn có thể sửa JS/state ở trình duyệt).
 */
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ProtectedRoute = ({ children, requireAdmin = false, requireStaff = false }) => {
  const { user, token, loading, isAdmin, canManageTests } = useAuth();
  const location = useLocation();

  // Chờ AuthContext khôi phục user từ token xong mới quyết định chuyển hướng
  if (loading) {
    return (
      <div className="flex-center" style={{ minHeight: '60vh' }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  // Chưa đăng nhập: đưa về /login và giữ lại đường dẫn định vào ban đầu trong location state
  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Chặn điều hướng UI nếu route yêu cầu quyền Admin hoặc quyền quản lý đề thi (Staff)
  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  if (requireStaff && !canManageTests) {
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute;

