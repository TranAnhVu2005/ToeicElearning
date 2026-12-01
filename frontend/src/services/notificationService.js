/*
 * Service quản lý thông báo cá nhân (/api/notifications/**).
 * Dùng tại Navbar (hiển thị badge số thông báo chưa đọc) và NotificationsPage.
 */
import apiClient from '../api/apiClient';

// Phát sự kiện để Navbar và NotificationsPage tự cập nhật lại số lượng chưa đọc sau khi đánh dấu đã đọc/xóa
const notifySubscribers = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('toeic:notifications-updated'));
  }
};

export const notificationService = {
  // GET /api/notifications/me — lấy danh sách thông báo theo bộ lọc (chưa đọc, phân loại, phân trang)
  getMine: async ({ unreadOnly = false, category = 'ALL', page = 1, size = 15 } = {}) =>
    (await apiClient.get('/notifications/me', { params: { unreadOnly, category, page, size } })).data,

  // Alias giữ tương thích ngược cho các component gọi tên hàm cũ
  getMyNotifications: async (params = {}) =>
    notificationService.getMine(params),

  // GET /api/notifications/me/unread-count — lấy tổng số thông báo chưa đọc để hiện trên chuông Navbar
  getUnreadCount: async () =>
    (await apiClient.get('/notifications/me/unread-count')).data,

  // PATCH /api/notifications/{id}/read — đánh dấu 1 thông báo đã đọc
  markRead: async (notificationId) => {
    const res = (await apiClient.patch(`/notifications/${notificationId}/read`)).data;
    notifySubscribers();
    return res;
  },

  markAsRead: async (notificationId) =>
    notificationService.markRead(notificationId),

  // PATCH /api/notifications/read-all — đánh dấu toàn bộ thông báo của user hiện tại là đã đọc
  markAllRead: async () => {
    const res = (await apiClient.patch('/notifications/read-all')).data;
    notifySubscribers();
    return res;
  },

  markAllAsRead: async () =>
    notificationService.markAllRead(),

  // DELETE /api/notifications/{id} — xóa một thông báo cụ thể
  deleteNotification: async (notificationId) => {
    const res = (await apiClient.delete(`/notifications/${notificationId}`)).data;
    notifySubscribers();
    return res;
  },

  // DELETE /api/notifications/read — dọn dẹp nhanh các thông báo đã đọc
  deleteReadNotifications: async () => {
    const res = (await apiClient.delete('/notifications/read')).data;
    notifySubscribers();
    return res;
  },
};
