/*
 * Axios instance dùng chung cho toàn bộ các file trong src/services/*.js.
 * Chịu trách nhiệm: gắn JWT Bearer token vào header, xử lý FormData upload,
 * và tự động xóa phiên + điều hướng về /login khi token hết hạn (401) hoặc tài khoản bị khóa (2009).
 */
import axios from 'axios';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const apiClient = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor: tự động đính kèm JWT từ localStorage (trừ các endpoint đăng nhập/đăng ký công khai)
apiClient.interceptors.request.use(
  (config) => {
    const url = String(config.url || '');
    const isPublicAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/google');
    const token = localStorage.getItem('accessToken');
    if (token && !isPublicAuthEndpoint) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    // Khi gửi FormData (upload file), phải gỡ Content-Type 'application/json' mặc định
    // để trình duyệt tự sinh header 'multipart/form-data; boundary=...' cho đúng chuẩn Spring Multipart.
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      if (typeof config.headers?.delete === 'function') {
        config.headers.delete('Content-Type');
      } else if (config.headers) {
        delete config.headers['Content-Type'];
        delete config.headers['content-type'];
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Kiểm tra lỗi có buộc phải xóa phiên đăng nhập hiện tại hay không (AuthContext cũng tái sử dụng hàm này):
// - 401: JWT thiếu, hết hạn hoặc sai chữ ký.
// - 403 kèm mã 2009 hoặc thông báo khóa tài khoản: tài khoản vừa bị Admin khóa.
// Các lỗi 403 thông thường (thiếu quyền VIP, không thuộc lớp học...) trả false để không đá user ra ngoài.
export const shouldClearSession = (error) => {
  const response = error?.response ?? error;
  if (response?.status === 401) return true;
  if (response?.status !== 403) return false;

  const data = response?.data;
  const message = typeof data === 'string' ? data : (data?.message || data?.error || '');
  return Number(data?.code) === 2009
    || message.toLocaleLowerCase().includes('khóa')
    || message.toLocaleLowerCase().includes('locked');
};

// Response interceptor: giữ nguyên phiên với 403 phân quyền bình thường, chỉ đăng xuất khi 401 hoặc bị khóa (2009)
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const status = error.response.status;
      const data = error.response.data;

      if (shouldClearSession(error)) {
        const errorMsg = typeof data === 'string' ? data : (data?.error || data?.message || '');
        const isLockError = status === 403 && (Number(data?.code) === 2009
          || errorMsg.toLocaleLowerCase().includes('khóa')
          || errorMsg.toLocaleLowerCase().includes('locked'));

        // Xóa thông tin phiên cũ trong localStorage
        localStorage.removeItem('accessToken');
        localStorage.removeItem('currentUser');

        // Chỉ chuyển về /login nếu hiện tại chưa ở trang /login để tránh vòng lặp redirect
        if (window.location.pathname !== '/login') {
          window.location.href = isLockError ? '/login?locked=true' : '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default apiClient;
