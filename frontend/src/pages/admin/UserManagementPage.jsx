/**
 * Trang quản lý tài khoản người dùng (/admin/users).
 * Hỗ trợ tìm kiếm có debounce, sắp xếp theo tên/ngày tạo, phân trang và khóa/mở khóa tài khoản (chặn admin tự khóa chính mình).
 */
import React, { useState, useEffect, useCallback } from 'react';
import { adminService } from '../../services/adminService';
import { useAuth } from '../../context/AuthContext';
import {
  Users,
  Search,
  Lock,
  Unlock,
  Shield,
  AlertTriangle,
  RefreshCw,
  Clock,
  ArrowUpDown,
} from 'lucide-react';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import Toast from '../../components/common/Toast';
import UserAvatar from '../../components/common/UserAvatar';
import AdminPageHeader from '../../components/common/AdminPageHeader';
import usersBanner from '../../assets/img/contact/daihoccantho.jpg';

const UserManagementPage = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  // Search state with debouncing
  const [searchInput, setSearchInput] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  const [sortBy, setSortBy] = useState('createdAt');
  const [direction, setDirection] = useState('DESC');

  // Status toggle confirmation modal
  const [selectedUser, setSelectedUser] = useState(null);
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // Chuẩn hóa trạng thái khóa vì backend/JSON có thể trả isLocked, locked hoặc 1/0
  const getIsLocked = (userObj) => {
    if (!userObj) return false;
    const val = userObj.isLocked ?? userObj.locked ?? userObj.is_locked;
    if (val === true || val === 1 || val === '1' || val === 'true') return true;
    return false;
  };

  // Tự động ẩn thông báo toast sau 3 giây
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Debounce từ khóa tìm kiếm 350ms và reset về trang 1 để tránh gọi API mỗi lần gõ phím
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedKeyword(searchInput);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Lấy danh sách tài khoản phân trang từ backend (GET /api/admin/users)
  const fetchUsers = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const res = await adminService.getUsers(currentPage, pageSize, debouncedKeyword, sortBy, direction);
      if (res.code === 1000 && res.data) {
        setLoadError(false);
        setUsers(res.data.content || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalElements(res.data.totalElements || 0);
      }
    } catch (err) {
      setLoadError(true);
      setToast({
        type: 'error',
        message: err.response?.data?.message || 'Không thể tải danh sách người dùng.',
      });
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [currentPage, pageSize, debouncedKeyword, sortBy, direction]);

  useEffect(() => {
    fetchUsers(true);
  }, [fetchUsers]);

  // Mở modal xác nhận trước khi khóa hoặc mở khóa tài khoản
  const handleOpenStatusModal = (user) => {
    setSelectedUser(user);
    setStatusModalOpen(true);
  };

  // Khóa/mở khóa tài khoản theo cơ chế optimistic UI (đổi trạng thái trên bảng ngay, rollback nếu API thất bại)
  const handleConfirmStatusChange = async () => {
    if (!selectedUser || actionLoading) return;

    const targetId = selectedUser.id;
    const currentLockedStatus = getIsLocked(selectedUser);
    const nextIsLocked = !currentLockedStatus; // Flip isLocked boolean

    try {
      setActionLoading(true);

      // 1. Optimistic update: Update state immediately so UI changes without delay
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === targetId ? { ...u, isLocked: nextIsLocked, locked: nextIsLocked } : u))
      );

      // Close modal right away
      setStatusModalOpen(false);

      // 2. Call backend API
      const res = await adminService.changeUserStatus(targetId, nextIsLocked);
      if (res.code === 1000) {
        setToast({
          type: 'success',
          message: `Đã ${nextIsLocked ? 'khóa' : 'mở khóa'} tài khoản ${selectedUser.userEmail} thành công!`,
        });
        // Silent sync from backend
        fetchUsers(false);
      } else {
        // Revert on error response
        setUsers((prevUsers) =>
          prevUsers.map((u) => (u.id === targetId ? { ...u, isLocked: currentLockedStatus, locked: currentLockedStatus } : u))
        );
        setToast({
          type: 'error',
          message: res.message || 'Thao tác không thành công.',
        });
      }
    } catch (err) {
      // Revert on failure
      setUsers((prevUsers) =>
        prevUsers.map((u) => (u.id === targetId ? { ...u, isLocked: currentLockedStatus, locked: currentLockedStatus } : u))
      );
      setToast({
        type: 'error',
        message: err.response?.data?.message || 'Thao tác không thành công. Vui lòng thử lại!',
      });
    } finally {
      setActionLoading(false);
      setSelectedUser(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateString;
    }
  };

  // Đảo chiều sắp xếp (ASC/DESC) khi bấm tiêu đề cột Người dùng hoặc Ngày tạo
  const toggleSort = (field) => {
    if (sortBy === field) {
      setDirection((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(field);
      setDirection('DESC');
    }
    setCurrentPage(1);
  };

  return (
    <main className="admin-page user-management-page min-h-screen pb-12">
      <AdminPageHeader
        eyebrow="Khu vực quản trị"
        eyebrowIcon={Users}
        title="Quản lý người dùng"
        description="Tra cứu tài khoản, theo dõi phân quyền và kiểm soát trạng thái truy cập hệ thống."
        bannerImage={usersBanner}
        actions={
          <button
            type="button"
            className="editorial-button-secondary inline-flex min-h-10 items-center gap-2 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-60"
            onClick={() => fetchUsers(true)}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Làm mới
          </button>
        }
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">

        {/* Toast Alert */}
        {toast && (
          <div className="user-management-toast">
            <Toast
              type={toast.type}
              message={toast.message}
              onClose={() => setToast(null)}
            />
          </div>
        )}

        {/* Overview Stats Bar */}
        <div className="admin-stats-bar user-management-stats">
          <div className="admin-stat-card">

            <div>
              <div className="admin-stat-count">{totalElements}</div>
              <div className="admin-stat-label">Tổng số tài khoản</div>
            </div>
          </div>

          <div className="admin-stat-card">

            <div>
              <div className="admin-stat-count">
                {users.filter((u) => !getIsLocked(u)).length}
              </div>
              <div className="admin-stat-label">Đang hoạt động</div>
            </div>
          </div>

          <div className="admin-stat-card">

            <div>
              <div className="admin-stat-count">
                {users.filter((u) => u.roleName === 'ROLE_ADMIN').length}
              </div>
              <div className="admin-stat-label">Quản trị viên</div>
            </div>
          </div>
        </div>

        {/* Search & Actions Toolbar */}
        <div className="table-toolbar-card user-management-toolbar">
          <div className="toolbar-search-box">
            <Search size={18} aria-hidden="true" />
            <input
              type="text"
              placeholder="Tìm theo tên, email hoặc số điện thoại..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="toolbar-search-input"
            />
            {searchInput && (
              <button
                onClick={() => setSearchInput('')}
                className="user-search-clear" aria-label="Xóa từ khóa tìm kiếm"
              >
                ✕
              </button>
            )}
          </div>

          <div className="user-toolbar-actions">
            <button
              className="btn btn-outline btn-sm user-refresh-button"
              onClick={() => fetchUsers(true)}
              disabled={loading}
              title="Làm mới dữ liệu"
            >
              <RefreshCw size={16} className={loading ? 'spin' : ''} /> Làm mới
            </button>
          </div>
        </div>

        {/* Users Data Table */}
        <div className="table-responsive-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th className="user-number-column">
                  STT
                </th>
                <th className="user-sortable">
                  <button type="button" onClick={() => toggleSort('userName')}>
                    Người dùng <ArrowUpDown size={12} aria-hidden="true" />
                  </button>
                </th>
                <th>Số điện thoại</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th className="user-sortable">
                  <button type="button" onClick={() => toggleSort('createdAt')}>
                    Ngày tạo <ArrowUpDown size={12} aria-hidden="true" />
                  </button>
                </th>
                <th style={{ textAlign: 'right' }}>Hành động</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7" className="user-table-state">
                    <div className="loading-spinner" style={{ margin: '0 auto 12px' }} />
                    <p className="text-muted">Đang tải danh sách người dùng...</p>
                  </td>
                </tr>
              ) : loadError ? (
                <tr>
                  <td colSpan="7" className="user-table-state">
                    <p>Không tải được danh sách tài khoản. Hãy thử tải lại.</p>
                    <button type="button" className="btn btn-outline btn-sm user-refresh-button" onClick={() => fetchUsers(true)}>
                      <RefreshCw size={15} /> Thử lại
                    </button>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="7" className="user-table-state">
                    <p className="text-muted">Không tìm thấy tài khoản nào khớp với từ khóa tìm kiếm.</p>
                  </td>
                </tr>
              ) : (
                users.map((item, index) => {
                  const stt = (currentPage - 1) * pageSize + index + 1;
                  const isSelf = currentUser?.id === item.id;
                  const locked = getIsLocked(item);
                  return (
                    <tr key={item.id}>
                      <td className="user-number-cell">
                        #{stt.toString().padStart(2, '0')}
                      </td>
                      <td>
                        <div className="user-table-cell">
                          <UserAvatar
                            src={item.userAvatar}
                            alt={item.userName || 'User'}
                            className="user-avatar-small"
                          />
                          <div>
                            <div className="user-table-name">
                              {item.userName} {isSelf && <span className="user-self-tag">Bạn</span>}
                            </div>
                            <div className="user-table-email">{item.userEmail}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="user-table-phone">{item.userNumberphone || '-'}</span>
                      </td>
                      <td>
                        <span className={`user-role-tag ${item.roleName === 'ROLE_ADMIN' ? 'is-admin' : item.roleName === 'ROLE_TEACHER' ? 'is-teacher' : 'is-learner'}`}>
                          {item.roleName === 'ROLE_ADMIN' ? (
                            <span className="user-tag-content">
                              <Shield size={12} /> Admin
                            </span>
                          ) : item.roleName === 'ROLE_TEACHER' ? (
                            'Giảng viên'
                          ) : (
                            'Học viên'
                          )}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`user-status-tag ${locked ? 'is-locked' : 'is-active'}`}
                        >
                          {locked ? 'Đã khóa' : 'Hoạt động'}
                        </span>
                      </td>
                      <td>
                        <div className="user-created-date">
                          <Clock size={13} /> {formatDate(item.createdAt)}
                        </div>
                      </td>
                      <td className="user-action-cell">
                        <button
                          className={`btn btn-sm user-lock-button ${locked ? 'is-unlock' : 'is-lock'}`}
                          onClick={() => handleOpenStatusModal(item)}
                          disabled={isSelf}
                          title={isSelf ? 'Không thể tự khóa tài khoản của chính mình' : locked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                        >
                          {locked ? (
                            <span className="user-tag-content">
                              <Unlock size={13} /> Mở khóa
                            </span>
                          ) : (
                            <span className="user-tag-content">
                              <Lock size={13} /> Khóa
                            </span>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* Pagination Footer */}
          <div className="table-pagination-footer">
            <div className="table-meta-text">
              Hiển thị <strong>{users.length}</strong> / <strong>{totalElements}</strong> người dùng
            </div>
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={statusModalOpen}
        onClose={() => !actionLoading && setStatusModalOpen(false)}
        title={getIsLocked(selectedUser) ? 'Xác nhận mở khóa tài khoản' : 'Xác nhận khóa tài khoản'}
        footer={
          <>
            <button
              className="btn btn-outline"
              onClick={() => setStatusModalOpen(false)}
              disabled={actionLoading}
            >
              Hủy bỏ
            </button>
            <button
              className={`btn ${getIsLocked(selectedUser) ? 'btn-primary' : 'btn-danger'}`}
              onClick={handleConfirmStatusChange}
              disabled={actionLoading}
            >
              {actionLoading ? 'Đang xử lý...' : getIsLocked(selectedUser) ? 'Mở khóa ngay' : 'Khóa ngay'}
            </button>
          </>
        }
      >
        <div className="user-status-confirmation">
          <div
            style={{
              padding: 12,
              borderRadius: 2,
              border: `1px solid ${getIsLocked(selectedUser) ? '#BFDBFE' : '#FECACA'}`,
              background: getIsLocked(selectedUser) ? '#EFF6FF' : '#FEF2F2',
              color: getIsLocked(selectedUser) ? '#1D4ED8' : '#B91C1C',
            }}
          >
            <AlertTriangle size={22} />
          </div>
          <div>
            <p style={{ fontWeight: 600, color: 'var(--gray-900)', marginBottom: 6 }}>
              Bạn có chắc chắn muốn {getIsLocked(selectedUser) ? 'mở khóa' : 'khóa'} tài khoản này?
            </p>
            <p style={{ fontSize: '0.9rem', color: 'var(--gray-600)', marginBottom: 8 }}>
              Người dùng: <strong>{selectedUser?.userName}</strong> ({selectedUser?.userEmail})
            </p>
            <p style={{ fontSize: '0.85rem', color: 'var(--gray-500)' }}>
              {getIsLocked(selectedUser)
                ? 'Tài khoản sẽ được mở khóa và có thể đăng nhập, sử dụng hệ thống bình thường.'
                : 'Sau khi khóa, người dùng sẽ không thể đăng nhập hoặc làm bài thi trên hệ thống.'}
            </p>
          </div>
        </div>
      </Modal>
    </main>
  );
};

export default UserManagementPage;
