/*
 * Service cho quy trình đăng ký/duyệt vai trò Giáo viên và tra cứu lịch sử thanh toán cá nhân.
 * Dùng tại TeacherApplicationPage, ProfilePage (xem giao dịch) và admin/TeacherApplicationsPage (duyệt/từ chối).
 */
import apiClient from '../api/apiClient';

export const teacherApplicationService = {
  // Học viên gửi đơn xin nâng cấp lên tài khoản Giáo viên (kèm lý do/giới thiệu bản thân)
  apply: async (statement) => (await apiClient.post('/teacher-applications', { statement })).data,
  // Lấy trạng thái đơn đăng ký giáo viên gần nhất của user đang đăng nhập
  getMine: async () => (await apiClient.get('/teacher-applications/me')).data,
  // Kiểm tra trạng thái một giao dịch PayOS cụ thể của user (dùng ở PaymentResultPage khi PayOS redirect về)
  getPayments: async (transactionReference) => (await apiClient.get(`/payments/me/${encodeURIComponent(transactionReference)}`)).data,
  // Lấy danh sách lịch sử thanh toán mua đề VIP của user hiện tại (phân trang)
  listPayments: async ({ page = 1, size = 10 } = {}) => (await apiClient.get('/payments/me', { params: { page, size } })).data,
  // Admin: lấy danh sách hồ sơ đăng ký giáo viên (lọc theo status nếu có)
  list: async ({ status = '', page = 1, size = 20 } = {}) => (await apiClient.get('/admin/teacher-applications', {
    params: { page, size, ...(status ? { status } : {}) },
  })).data,
  // Admin: duyệt hồ sơ (backend nâng role user lên ROLE_TEACHER)
  approve: async (id) => (await apiClient.patch(`/admin/teacher-applications/${id}/approve`)).data,
  // Admin: từ chối hồ sơ kèm lý do phản hồi
  reject: async (id, reason) => (await apiClient.patch(`/admin/teacher-applications/${id}/reject`, { reason })).data,
};
