/**
 * Trang quản lý lịch sử giao dịch PayOS (/admin/payments).
 * Cho phép admin dùng bộ lọc 2 tầng để tra cứu giao dịch (đăng ký giáo viên / mua đề VIP) và mở xem chi tiết đối soát PayOS từng giao dịch.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, CreditCard, LoaderCircle, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { adminService } from '../../services/adminService';
import AdminPageHeader from '../../components/common/AdminPageHeader';
import paymentsBanner from '../../assets/img/courses/biasach.jpg';

const statusLabel = {
  PENDING: 'Đang xử lý',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Hết hạn',
};
const productLabel = {
  TEACHER_APPLICATION: 'Đăng ký giáo viên',
  TEST_VIP: 'Mua đề VIP',
};

const formatVnd = (amount) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(
    Number(amount || 0)
  );
const formatVietnamDateTime = (value) => {
  if (!value) return '—';
  const hasZone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);
  const date = new Date(hasZone ? value : `${value}+07:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
};

const PaymentManagementPage = () => {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [keywordDraft, setKeywordDraft] = useState('');
  const [filters, setFilters] = useState({ keyword: '', status: '', productType: '', fromDate: '', toDate: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedPaymentId, setExpandedPaymentId] = useState('');
  const [paymentDetails, setPaymentDetails] = useState({});
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  // Bộ đếm thế hệ request giúp bỏ qua response cũ khi admin đổi bộ lọc hoặc bấm xem chi tiết liên tiếp
  const requestGeneration = useRef(0);
  const detailRequestGeneration = useRef(0);
  const invalidDateRange = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);
  const hasActiveFilters = Boolean(
    keywordDraft.trim() || filters.keyword || filters.status || filters.productType || filters.fromDate || filters.toDate
  );

  // Gọi GET /api/admin/payments theo bộ lọc và phân trang; chặn trước khi gọi API nếu khoảng ngày ngược nhau
  const loadPayments = useCallback(async () => {
    const requestId = ++requestGeneration.current;
    if (filters.fromDate && filters.toDate && filters.fromDate > filters.toDate) {
      setRows([]);
      setTotalPages(0);
      setTotalElements(0);
      setError('Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const params = {
      numberPage: page,
      sizeOfPage: 20,
      sortBy: 'paymentDate',
      direction: 'DESC',
      ...(filters.keyword ? { keyword: filters.keyword } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.productType ? { productType: filters.productType } : {}),
      ...(filters.fromDate ? { fromDate: `${filters.fromDate}T00:00:00` } : {}),
      ...(filters.toDate ? { toDate: `${filters.toDate}T23:59:59.999999999` } : {}),
    };
    try {
      const response = await adminService.getPayments(params);
      if (requestId !== requestGeneration.current) return;
      if (response.code !== 1000 || !response.data) {
        throw new Error(response.message || 'Không tải được lịch sử giao dịch.');
      }
      setRows(response.data.content || []);
      setTotalPages(response.data.totalPages || 0);
      setTotalElements(response.data.totalElements || 0);
    } catch (err) {
      if (requestId === requestGeneration.current) {
        setRows([]);
        setTotalPages(0);
        setTotalElements(0);
        setError(err.response?.data?.message || err.message || 'Không tải được lịch sử giao dịch.');
      }
    } finally {
      if (requestId === requestGeneration.current) setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadPayments();
    return () => {
      requestGeneration.current += 1;
    };
  }, [loadPayments]);

  // Chỉ áp dụng keywordDraft vào filters khi bấm Tìm kiếm (hoặc Enter), còn dropdown/ngày lọc ngay khi thay đổi
  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setFilters((current) => ({ ...current, keyword: keywordDraft.trim() }));
  };

  // Xóa toàn bộ từ khóa, bộ lọc ngày/trạng thái và đưa về trang 1
  const handleResetFilters = () => {
    setKeywordDraft('');
    setPage(1);
    setError('');
    setFilters({ keyword: '', status: '', productType: '', fromDate: '', toDate: '' });
  };

  // Đóng/mở hàng chi tiết giao dịch PayOS; tái sử dụng cache paymentDetails nếu đã tải trước đó
  const togglePaymentDetails = async (paymentId) => {
    if (expandedPaymentId === paymentId) {
      detailRequestGeneration.current += 1;
      setExpandedPaymentId('');
      setDetailLoading(false);
      setDetailError('');
      return;
    }
    setExpandedPaymentId(paymentId);
    setDetailError('');
    if (paymentDetails[paymentId]) return;

    const requestId = ++detailRequestGeneration.current;
    setDetailLoading(true);
    try {
      const response = await adminService.getPaymentDetails(paymentId);
      if (requestId !== detailRequestGeneration.current) return;
      if (response.code !== 1000 || !response.data) {
        throw new Error(response.message || 'Không tải được chi tiết giao dịch.');
      }
      setPaymentDetails((current) => ({ ...current, [paymentId]: response.data }));
    } catch (err) {
      if (requestId === detailRequestGeneration.current) {
        setDetailError(err.response?.data?.message || err.message || 'Không tải được chi tiết giao dịch.');
      }
    } finally {
      if (requestId === detailRequestGeneration.current) setDetailLoading(false);
    }
  };

  return (
    <main className="admin-page min-h-screen pb-12 text-slate-900">
      <AdminPageHeader
        eyebrow="Khu vực quản trị"
        eyebrowIcon={CreditCard}
        title="Lịch sử thanh toán"
        description="Tra cứu giao dịch đã ghi nhận trong hệ thống."
        bannerImage={paymentsBanner}
        actions={
          <button
            type="button"
            onClick={loadPayments}
            disabled={loading || invalidDateRange}
            className="editorial-button-secondary inline-flex items-center gap-2 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Làm mới
          </button>
        }
      />

      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">

        {error && (
          <div role="alert" className="mb-5 border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">
            {error}
          </div>
        )}

        {/* Bộ lọc 2 tầng: tầng 1 tìm từ khóa toàn chiều ngang, tầng 2 lọc trạng thái/loại sản phẩm/ngày và nút Đặt lại */}
        <form
          onSubmit={handleSearch}
          className="mb-6 space-y-3 border border-slate-200 bg-white p-4"
        >
          <label className="block w-full">
            <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Người trả / Email / Mã GD
            </span>
            <input
              value={keywordDraft}
              onChange={(event) => setKeywordDraft(event.target.value)}
              maxLength={120}
              placeholder="Nhập tên, email hoặc mã giao dịch cần tìm..."
              className="h-[42px] w-full border border-slate-300 bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
            />
          </label>

          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
            <label className="flex flex-col">
              <span className="mb-1.5 block whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-slate-700">
                Trạng thái
              </span>
              <select
                value={filters.status}
                onChange={(event) => {
                  setPage(1);
                  setFilters((current) => ({ ...current, status: event.target.value }));
                }}
                className="h-[42px] w-full border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
              >
                <option value="">Tất cả</option>
                <option value="PENDING">Đang xử lý</option>
                <option value="SUCCESS">Thành công</option>
                <option value="FAILED">Thất bại</option>
                <option value="CANCELLED">Đã hủy</option>
                <option value="EXPIRED">Hết hạn</option>
              </select>
            </label>
            <label className="flex flex-col">
              <span className="mb-1.5 block whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-slate-700">
                Loại sản phẩm
              </span>
              <select
                value={filters.productType}
                onChange={(event) => {
                  setPage(1);
                  setFilters((current) => ({ ...current, productType: event.target.value }));
                }}
                className="h-[42px] w-full border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
              >
                <option value="">Tất cả</option>
                <option value="TEACHER_APPLICATION">Đăng ký giáo viên</option>
                <option value="TEST_VIP">Mua đề VIP</option>
              </select>
            </label>
            <label className="flex flex-col">
              <span className="mb-1.5 block whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-slate-700">
                Từ ngày
              </span>
              <input
                type="date"
                value={filters.fromDate}
                onChange={(event) => {
                  setPage(1);
                  setFilters((current) => ({ ...current, fromDate: event.target.value }));
                }}
                className="h-[42px] w-full border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <label className="flex flex-col">
              <span className="mb-1.5 block whitespace-nowrap text-xs font-semibold uppercase tracking-wider text-slate-700">
                Đến ngày
              </span>
              <input
                type="date"
                value={filters.toDate}
                onChange={(event) => {
                  setPage(1);
                  setFilters((current) => ({ ...current, toDate: event.target.value }));
                }}
                className="h-[42px] w-full border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
              />
            </label>
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-1">
              <button
                type="submit"
                disabled={invalidDateRange}
                className="editorial-button-primary inline-flex h-[42px] flex-1 items-center justify-center gap-2 whitespace-nowrap px-4 text-sm font-semibold disabled:opacity-50 lg:flex-none"
              >
                <Search size={16} /> Tìm kiếm
              </button>
              <button
                type="button"
                onClick={handleResetFilters}
                disabled={!hasActiveFilters && page === 1}
                title="Đặt lại toàn bộ bộ lọc"
                className="editorial-button-secondary inline-flex h-[42px] items-center justify-center gap-1.5 whitespace-nowrap bg-white px-3.5 text-sm font-semibold disabled:opacity-50"
              >
                <RotateCcw size={15} /> Đặt lại
              </button>
            </div>
          </div>
        </form>
        {invalidDateRange && (
          <p role="alert" className="-mt-3 mb-5 border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800">
            Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.
          </p>
        )}

        {/* Bảng lịch sử giao dịch và hàng chi tiết PayOS mở rộng theo từng dòng */}
        <section className="overflow-hidden border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#F8FAFC] px-4 py-3">
            <h2 className="text-sm font-bold text-slate-900">Giao dịch</h2>
            <span className="text-xs font-semibold tabular-nums text-slate-600">{totalElements} bản ghi</span>
          </div>
          {loading ? (
            <p className="p-8 text-center text-sm text-slate-500">Đang tải giao dịch…</p>
          ) : error ? (
            <p className="p-8 text-center text-sm text-slate-600">
              Không thể tải giao dịch. Hãy kiểm tra bộ lọc hoặc thử làm mới.
            </p>
          ) : rows.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Không tìm thấy giao dịch phù hợp.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <tr>
                    {['Người thanh toán', 'Sản phẩm', 'Mã giao dịch', 'Số tiền', 'Trạng thái', 'Tạo lúc', 'Thanh toán lúc', ''].map(
                      (heading, index) => (
                        <th key={heading || `details-${index}`} className="px-4 py-3">
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {rows.map((row) => {
                    const detail = paymentDetails[row.id];
                    const expanded = expandedPaymentId === row.id;
                    return (
                      <React.Fragment key={row.id}>
                        <tr className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <span className="block font-semibold text-slate-900">{row.payerName}</span>
                            <span className="text-xs text-slate-500">{row.payerEmail}</span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="block font-semibold text-slate-900">
                              {productLabel[row.productType] || row.productType || 'Chưa xác định'}
                            </span>
                            {row.productName && <span className="text-xs text-slate-500">{row.productName}</span>}
                          </td>
                          <td className="admin-tech-code px-4 py-3 text-xs text-slate-700">{row.transactionReference}</td>
                          <td className="px-4 py-3 font-semibold tabular-nums text-slate-900">{formatVnd(row.amount)}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block border px-2 py-0.5 text-xs font-semibold ${row.status === 'SUCCESS'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : row.status === 'FAILED' || row.status === 'CANCELLED' || row.status === 'EXPIRED'
                                  ? 'border-red-200 bg-red-50 text-red-700'
                                  : 'border-amber-200 bg-amber-50 text-amber-800'
                                }`}
                            >
                              {statusLabel[row.status] || row.status || 'Chưa xác định'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs tabular-nums text-slate-600">{formatVietnamDateTime(row.paymentDate)}</td>
                          <td className="px-4 py-3 text-xs tabular-nums text-slate-600">{formatVietnamDateTime(row.paidAt)}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              aria-label={`${expanded ? 'Ẩn' : 'Xem'} chi tiết giao dịch ${row.transactionReference}`}
                              aria-expanded={expanded}
                              onClick={() => togglePaymentDetails(row.id)}
                              className="editorial-button-secondary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold"
                            >
                              {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />} Chi tiết
                            </button>
                          </td>
                        </tr>
                        {expanded && (
                          <tr id={`payment-details-${row.id}`} className="bg-[#F8FAFC]">
                            <td colSpan={8} className="p-4">
                              {detailLoading && (
                                <p className="flex items-center gap-2 text-xs font-semibold text-slate-600">
                                  <LoaderCircle size={15} className="animate-spin" /> Đang tải chi tiết giao dịch…
                                </p>
                              )}
                              {detailError && (
                                <p role="alert" className="border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                                  {detailError}
                                </p>
                              )}
                              {detail && (
                                <dl className="grid gap-3 text-xs sm:grid-cols-2 xl:grid-cols-4">
                                  <div>
                                    <dt className="font-semibold uppercase tracking-wider text-slate-500">ID giao dịch nội bộ</dt>
                                    <dd className="admin-tech-code mt-1 break-all text-slate-900">{detail.id}</dd>
                                  </div>
                                  <div>
                                    <dt className="font-semibold uppercase tracking-wider text-slate-500">Mã tham chiếu PayOS</dt>
                                    <dd className="admin-tech-code mt-1 break-all text-slate-900">
                                      {detail.providerTransactionNumber || 'Chưa nhận được'}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="font-semibold uppercase tracking-wider text-slate-500">Mã phản hồi PayOS</dt>
                                    <dd className="admin-tech-code mt-1 text-slate-900">
                                      {detail.providerResponseCode || 'Chưa nhận được'}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="font-semibold uppercase tracking-wider text-slate-500">Trạng thái xử lý PayOS</dt>
                                    <dd className="admin-tech-code mt-1 text-slate-900">
                                      {detail.providerTransactionStatus || 'Chưa nhận được'}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="font-semibold uppercase tracking-wider text-slate-500">ID người thanh toán</dt>
                                    <dd className="admin-tech-code mt-1 break-all text-slate-900">{detail.payerId}</dd>
                                  </div>
                                  <div>
                                    <dt className="font-semibold uppercase tracking-wider text-slate-500">Loại tiền</dt>
                                    <dd className="mt-1 font-semibold text-slate-900">{detail.currency || 'VND'}</dd>
                                  </div>
                                  <div>
                                    <dt className="font-semibold uppercase tracking-wider text-slate-500">Thời điểm thanh toán</dt>
                                    <dd className="mt-1 tabular-nums text-slate-900">{formatVietnamDateTime(detail.paidAt)}</dd>
                                  </div>
                                </dl>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex items-center justify-between border-t border-slate-200 bg-[#F8FAFC] px-4 py-3">
            <span className="text-xs font-semibold tabular-nums text-slate-600">
              Trang {totalPages ? page : 0} / {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
                className="editorial-button-secondary px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Trước
              </button>
              <button
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="editorial-button-secondary px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              >
                Sau
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default PaymentManagementPage;
