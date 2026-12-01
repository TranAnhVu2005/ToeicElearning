/*
 * Service gọi API thanh toán PayOS để mở khóa đề thi VIP.
 * Được gọi từ CourseDetailPage khi người dùng bấm mua đề VIP, backend trả về link checkout PayOS.
 */
import apiClient from '../api/apiClient';

export const vipPurchaseService = {
  // POST /api/payments/vip/checkout — tạo giao dịch PayOS cho testId tương ứng
  checkout: async (testId) => (await apiClient.post('/payments/vip/checkout', { testId })).data,
};
