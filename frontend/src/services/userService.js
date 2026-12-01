/*
 * Service thao tác với thông tin cá nhân và bảo mật của người dùng đang đăng nhập (/api/user/**).
 * Được gọi bởi AuthContext (đồng bộ profile khi reload), ProfilePage và các trang làm bài (presence).
 */
import apiClient from '../api/apiClient';

export const userService = {
  // GET /api/user/me — lấy hồ sơ mới nhất của tài khoản hiện tại
  getProfile: async () => {
    const response = await apiClient.get('/user/me');
    return response.data; // ApiResponse<UserResponseDTO>
  },

  // POST /api/user/presence — gửi nhịp ping hoạt động để thống kê user đang online
  heartbeat: async () => {
    const response = await apiClient.post('/user/presence');
    return response.data;
  },

  // PATCH /api/user/updateprofile — cập nhật thông tin cá nhân và ảnh đại diện (nếu có)
  // Hỗ trợ truyền sẵn FormData hoặc Object thông thường rồi tự đóng gói sang FormData
  updateProfile: async (updateData) => {
    let payload;
    if (updateData instanceof FormData) {
      payload = updateData;
    } else {
      payload = new FormData();
      if (updateData.userName) payload.append('userName', updateData.userName.trim());
      if (updateData.userEmail) payload.append('userEmail', updateData.userEmail.trim().toLowerCase());
      if (updateData.userNumberphone) payload.append('userNumberphone', updateData.userNumberphone.trim());
      
      // Nếu người dùng chọn file ảnh đại diện mới từ thiết bị
      if (updateData.file) {
        payload.append('file', updateData.file);
      }
    }

    const response = await apiClient.patch('/user/updateprofile', payload);
    return response.data; // ApiResponse<UserResponseDTO>
  },

  // POST /api/user/changepassword — đổi mật khẩu cho tài khoản đã có mật khẩu nội bộ
  // passwordData: { oldUserPassword, newUserPassword }
  changePassword: async (passwordData) => {
    const response = await apiClient.post('/user/changepassword', {
      oldUserPassword: passwordData.oldUserPassword,
      newUserPassword: passwordData.newUserPassword,
    });
    return response.data; // ApiResponse<Void>
  },

  // POST /api/user/setpassword — đặt mật khẩu nội bộ lần đầu cho tài khoản chỉ đăng nhập bằng Google
  // Yêu cầu kèm googleIdToken mới để xác minh lại chủ tài khoản trước khi cho phép đặt mật khẩu
  setLocalPassword: async ({ googleIdToken, newUserPassword }) => {
    const response = await apiClient.post('/user/setpassword', { googleIdToken, newUserPassword });
    return response.data;
  },
};
