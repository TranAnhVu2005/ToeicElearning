/*
 * Điểm khởi chạy (entry point) của ứng dụng React trên Vite.
 * Nạp stylesheet toàn cục (index, editorial theme) và gắn <App /> vào thẻ #root
 * bên trong GoogleOAuthProvider để hỗ trợ nút đăng nhập/liên kết Google trên các trang.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './editorial.css'
import './editorial-application.css'
import App from './App.jsx'
import { GoogleOAuthProvider } from '@react-oauth/google';

// Client ID lấy từ biến môi trường Vite (fallback về Client ID dev mặc định khi chưa cấu hình .env)
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "1009775225287-9oagpu4mfa65ktdhhaob45r7v5thet98.apps.googleusercontent.com";

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <App />
    </GoogleOAuthProvider>
  </StrictMode>
);
