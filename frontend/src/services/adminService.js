/*
 * Service gọi các API quản trị (/api/admin/**) dành riêng cho ROLE_ADMIN.
 * Được dùng bởi AdminDashboardPage, UserManagementPage và PaymentManagementPage.
 */
import apiClient from '../api/apiClient';

export const adminService = {
  // GET /api/admin/users — lấy danh sách tài khoản có phân trang, tìm kiếm và sắp xếp
  getUsers: async (numberPage = 1, sizeOfPage = 10, keyWord = '', sortBy = 'createdAt', direction = 'DESC') => {
    const response = await apiClient.get('/admin/users', {
      params: {
        numberPage,
        sizeOfPage,
        ...(keyWord?.trim() ? { keyWord: keyWord.trim() } : {}),
        sortBy,
        direction,
      },
    });
    return response.data; // ApiResponse<PageResponse<AdminResponseDTO>>
  },

  // PATCH /api/admin/changestatus — khóa hoặc mở khóa tài khoản người dùng
  // Gửi cả 'isLocked' và 'locked' để tương thích với cách Jackson bind thuộc tính boolean ở DTO backend
  changeUserStatus: async (userId, isLocked) => {
    const targetStatus = Boolean(isLocked);
    const response = await apiClient.patch('/admin/changestatus', {
      userId,
      isLocked: targetStatus,
      locked: targetStatus,
    });
    return response.data; // ApiResponse<AdminResponseDTO>
  },

  // GET /api/admin/payments — danh sách giao dịch PayOS (lọc theo trạng thái/từ khóa qua params)
  getPayments: async (params = {}) => (await apiClient.get('/admin/payments', { params })).data,
  // GET /api/admin/payments/{paymentId} — chi tiết một giao dịch thanh toán
  getPaymentDetails: async (paymentId) => (await apiClient.get(`/admin/payments/${paymentId}`)).data,

  // Nhóm API thống kê cho AdminDashboardPage (tổng quan, lượt thi theo ngày, hoạt động ngày/tháng)
  getMetricsOverview: async () => (await apiClient.get('/admin/metrics/overview')).data,

  getDailyTestMetrics: async (from, to) => (await apiClient.get('/admin/metrics/tests', { params: { from, to } })).data,

  getDailyActivityMetrics: async (from, to) =>
    (await apiClient.get('/admin/metrics/activity', { params: { from, to } })).data,

  getMonthlyActivityMetrics: async (months = 6) =>
    (await apiClient.get('/admin/metrics/activity/monthly', { params: { months } })).data,

  // GET /api/admin/audit-events — nhật ký kiểm toán thao tác quản trị (phân trang)
  getAuditEvents: async (page = 1, size = 20) => (await apiClient.get('/admin/audit-events', { params: { page, size } })).data,
};
