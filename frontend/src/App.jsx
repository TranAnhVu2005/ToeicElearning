/*
 * Khung định tuyến chính của ứng dụng React (kết nối URL với từng page).
 * Luồng bọc ngoài: BrowserRouter -> AuthProvider -> Layout (Navbar, main, AiAssistantWidget, Footer).
 * Các trang được lazy-load theo route để giảm dung lượng tải lần đầu.
 */
import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';


// Thành phần khung dùng chung toàn trang
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/layout/ProtectedRoute';
import ErrorBoundary from './components/common/ErrorBoundary';
import AiAssistantWidget from './components/common/AiAssistantWidget';

// Lazy-load từng page theo route để chỉ tải JS của trang khi người dùng truy cập
const HomePage = lazy(() => import('./pages/HomePage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const CoursesPage = lazy(() => import('./pages/CoursesPage'));
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage'));
const ExamTakePage = lazy(() => import('./pages/ExamTakePage'));
const DictationTakePage = lazy(() => import('./pages/DictationTakePage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const UserManagementPage = lazy(() => import('./pages/admin/UserManagementPage'));
const TestManagementPage = lazy(() => import('./pages/admin/TestManagementPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const TestResultPage = lazy(() => import('./pages/TestResultPage'));
const ClassroomsPage = lazy(() => import('./pages/ClassroomsPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const PaymentManagementPage = lazy(() => import('./pages/admin/PaymentManagementPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const TeacherApplicationPage = lazy(() => import('./pages/TeacherApplicationPage'));
const PaymentResultPage = lazy(() => import('./pages/PaymentResultPage'));
const TeacherApplicationsPage = lazy(() => import('./pages/admin/TeacherApplicationsPage'));

// Truyền key={testId} để khi chuyển từ đề A sang đề B trên cùng URL pattern, React remount lại component và reset state
const CourseDetailRoute = () => {
  const { testId } = useParams();
  return <CourseDetailPage key={testId} />;
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="app-container app-shell">
          <Navbar />
          <main className="main-content">
            {/* ErrorBoundary chặn lỗi render bất ngờ; Suspense hiển thị fallback trong lúc chờ tải chunk của page */}
            <ErrorBoundary>
              <Suspense fallback={<div className="neo-route-loading" role="status" aria-live="polite">Đang mở trang…</div>}>
                <Routes>
              {/* Nhóm route công khai (không cần đăng nhập) */}
              <Route path="/" element={<HomePage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/practice" element={<Navigate to="/courses" replace />} />
              <Route path="/courses" element={<CoursesPage />} />
              <Route path="/courses/:testId" element={<CourseDetailRoute />} />
              {/* Nhóm route yêu cầu đăng nhập (ProtectedRoute kiểm tra token & user từ AuthContext) */}
              <Route path="/courses/:testId/take" element={<ProtectedRoute><ExamTakePage /></ProtectedRoute>} />
              <Route path="/results/:resultId" element={<ProtectedRoute><TestResultPage /></ProtectedRoute>} />
              <Route path="/classrooms" element={<ProtectedRoute><ClassroomsPage /></ProtectedRoute>} />
              <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
              <Route path="/teacher/application" element={<ProtectedRoute><TeacherApplicationPage /></ProtectedRoute>} />
              <Route path="/payment/result" element={<ProtectedRoute><PaymentResultPage /></ProtectedRoute>} />
              <Route path="/courses/:testId/dictation" element={<DictationTakePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Hồ sơ cá nhân người dùng (bắt buộc đăng nhập) */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Nhóm route quản trị viên (requireAdmin={true} chỉ cho phép ROLE_ADMIN) */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute requireAdmin={true}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/teacher-applications"
                element={
                  <ProtectedRoute requireAdmin={true}>
                    <TeacherApplicationsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute requireAdmin={true}>
                    <UserManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/payments"
                element={
                  <ProtectedRoute requireAdmin={true}>
                    <PaymentManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/tests"
                element={
                  <ProtectedRoute requireAdmin={true}>
                    <TestManagementPage />
                  </ProtectedRoute>
                }
              />


              {/* Fallback 404 khi URL không khớp route nào */}
              <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
          </ErrorBoundary>
        </main>
        {/* Widget Trợ lý AI Nuna đặt ngoài <main> để giữ trạng thái hội thoại xuyên suốt khi chuyển trang */}
        <AiAssistantWidget />
        <Footer />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
