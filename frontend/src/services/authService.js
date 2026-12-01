/*
 * Service gọi các API xác thực công khai (/api/auth/**).
 * Được AuthContext gọi khi người dùng đăng nhập, đăng ký hoặc đăng nhập bằng Google.
 */
import apiClient from '../api/apiClient';

export const authService = {
  // POST /api/auth/login — đăng nhập bằng email hoặc SĐT + mật khẩu
  // credentials: { emailOrPhone, userPassword }
  login: async (credentials) => {
    const response = await apiClient.post('/auth/login', {
      emailOrPhone: credentials.emailOrPhone?.trim(),
      userPassword: credentials.userPassword,
    });
    return response.data; // ApiResponse<AuthResponseDTO>
  },

  // POST /api/auth/register — đăng ký tài khoản mới (email được chuẩn hóa chữ thường)
  // userData: { userName, userEmail, userNumberphone, userPassword, userAvatar }
  register: async (userData) => {
    const response = await apiClient.post('/auth/register', {
      userName: userData.userName?.trim(),
      userEmail: userData.userEmail?.trim().toLowerCase(),
      userNumberphone: userData.userNumberphone?.trim(),
      userPassword: userData.userPassword,
      userAvatar: userData.userAvatar || null,
    });
    return response.data; // ApiResponse<AuthResponseDTO>
  },

  // POST /api/auth/google — gửi Google idToken lên backend xác thực và đổi lấy JWT nội bộ
  loginWithGoogle: async (idToken) => {
    const response = await apiClient.post('/auth/google', { idToken });
    return response.data; // ApiResponse<AuthResponseDTO>
  },

};
