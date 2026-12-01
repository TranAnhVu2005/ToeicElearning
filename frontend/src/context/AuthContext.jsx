/*
 * Context quản lý trạng thái đăng nhập (user, JWT token, loading) và phân quyền UI cho toàn ứng dụng.
 * Được bọc ở App.jsx; các component/route sử dụng thông qua hook useAuth().
 */
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { shouldClearSession } from '../api/apiClient';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Khôi phục user từ localStorage ngay khi khởi tạo để giao diện không bị chớp khi reload;
  // bọc try/catch để tránh crash app nếu chuỗi JSON trong storage bị lỗi.
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('currentUser');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      localStorage.removeItem('currentUser');
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('accessToken') || null);
  const [loading, setLoading] = useState(true);

  // Khi có token (reload trang hoặc vừa đăng nhập), gọi GET /api/user/me để đồng bộ lại thông tin mới nhất
  // (ví dụ: vừa được duyệt lên ROLE_TEACHER hoặc vừa bị Admin khóa tài khoản).
  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const res = await userService.getProfile();
          if (res.code === 1000 && res.data) {
            setUser(res.data);
            localStorage.setItem('currentUser', JSON.stringify(res.data));
          }
        } catch (err) {
          console.warn('Could not synchronize current user profile.', {
            status: err.response?.status ?? null,
          });
          // Chỉ xóa phiên khi gặp 401 hoặc lỗi khóa tài khoản 2009; giữ nguyên nếu chỉ là 403 thiếu quyền tài nguyên
          if (shouldClearSession(err)) {
            localStorage.removeItem('accessToken');
            localStorage.removeItem('currentUser');
            setToken(null);
            setUser(null);
          }
        }
      }
      setLoading(false);
    };
    initAuth();
  }, [token]);

  // Đăng nhập bằng email/SĐT + mật khẩu, tách accessToken và userData lưu vào localStorage
  const login = async (credentials) => {
    const res = await authService.login(credentials);
    if (res.code === 1000 && res.data) {
      const { accessToken, ...userData } = res.data;
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('currentUser', JSON.stringify(userData));
      setToken(accessToken);
      setUser(userData);
      return userData;
    } else {
      throw new Error(res.message || 'Đăng nhập thất bại');
    }
  };

  // Đăng ký tài khoản mới và tự động đăng nhập luôn bằng accessToken server trả về
  const register = async (userData) => {
    const res = await authService.register(userData);
    if (res.code === 1000 && res.data) {
      const { accessToken, ...userRes } = res.data;
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('currentUser', JSON.stringify(userRes));
      setToken(accessToken);
      setUser(userRes);
      return userRes;
    } else {
      throw new Error(res.message || 'Đăng ký thất bại');
    }
  };

  // Đăng nhập bằng Google OAuth (gửi idToken từ Google lên backend xác thực và cấp JWT của hệ thống)
  const loginWithGoogle = async (idToken) => {
    const res = await authService.loginWithGoogle(idToken);
    if (res.code === 1000 && res.data) {
      const { accessToken, ...userData } = res.data;
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('currentUser', JSON.stringify(userData));
      setToken(accessToken);
      setUser(userData);
      return userData;
    } else {
      throw new Error(res.message || 'Đăng nhập với Google thất bại');
    }
  };

  const logout = () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('currentUser');
    setToken(null);
    setUser(null);
  };

  // Cập nhật cục bộ thông tin user (tên, avatar...) sau khi sửa hồ sơ thành công mà không cần reload
  const updateUser = useCallback((updatedData) => {
    setUser((prev) => {
      const newUserData = { ...prev, ...updatedData };
      localStorage.setItem('currentUser', JSON.stringify(newUserData));
      return newUserData;
    });
  }, []);

  // Kiểm tra linh hoạt theo nhiều dạng cấu trúc DTO role (chuỗi role, roleName hoặc object role.roleName)
  // Lưu ý: các cờ này chỉ phục vụ hiển thị/điều hướng UI, backend vẫn kiểm tra RBAC thực tế trên từng API.
  const isAdmin =
    user?.role === 'ROLE_ADMIN' ||
    user?.roleName === 'ROLE_ADMIN' ||
    user?.role?.roleName === 'ROLE_ADMIN';

  const isTeacher =
    user?.role === 'ROLE_TEACHER' ||
    user?.roleName === 'ROLE_TEACHER' ||
    user?.role?.roleName === 'ROLE_TEACHER';

  const canManageTests = Boolean(isAdmin || isTeacher);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        updateUser,
        isAdmin,
        isTeacher,
        canManageTests,
        isAuthenticated: !!token && !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );

};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
