/*
 * Service trung tâm cho toàn bộ nghiệp vụ Đề thi & Làm bài (/api/exam/**).
 * Phục vụ các luồng: xem danh mục đề, làm bài thi / Dictation, lưu phiên thi dở (resume),
 * xem lại kết quả, quản lý đề riêng của lớp học, CRUD đề thi Admin và bình luận dưới đề thi.
 */
import apiClient from '../api/apiClient';

export const examService = {
  // GET /api/exam/list — lấy danh sách đề công khai (hỗ trợ lọc từ khóa, category, VIP và phân trang)
  getTests: async (numberPage = 1, sizeOfPage = 9, keyWord = '', sortBy = 'createdAt', direction = 'DESC', status = null, category = 'ALL', isVip = null) => {
    const params = {
      numberPage,
      sizeOfPage,
      ...(keyWord?.trim() ? { keyWord: keyWord.trim() } : {}),
      sortBy,
      direction,
      category,
    };
    if (status) {
      params.status = status;
    }
    if (isVip !== null && isVip !== undefined && isVip !== '' && isVip !== 'ALL') {
      params.isVip = isVip === true || isVip === 'VIP' || isVip === 'true';
    }
    const response = await apiClient.get('/exam/list', { params });
    return response.data; // ApiResponse<PageResponse<Test>>
  },

  // Admin: lấy danh sách tất cả đề (kể cả DRAFT/ARCHIVED) trong TestManagementPage
  getAdminTests: async (numberPage = 1, sizeOfPage = 9, keyWord = '', sortBy = 'createdAt', direction = 'DESC', status = 'PUBLISHED') => {
    const response = await apiClient.get('/exam/admin/list', {
      params: { numberPage, sizeOfPage, keyWord: keyWord?.trim() || '', sortBy, direction, status },
    });
    return response.data;
  },

  // GET /api/exam/{testID} — lấy thông tin chi tiết đề + danh sách Part (chưa kèm đáp án đúng)
  getTestDetail: async (testId) => {
    const response = await apiClient.get(`/exam/${testId}`);
    return response.data; // ApiResponse<Test>
  },

  // GET /api/exam/{testID}/dictation — lấy dữ liệu nghe chép chính tả (audio + transcript đã ẩn từ)
  getDictationData: async (testId) => (
    await apiClient.get(`/exam/${testId}/dictation`)
  ).data,

  // GET /api/exam/{testID}/access — kiểm tra user hiện tại đã mở khóa đề VIP hoặc có quyền vào đề chưa
  getTestAccess: async (testId) => (await apiClient.get(`/exam/${testId}/access`)).data,

  // Admin: lấy full chi tiết đề gồm cả đáp án đúng/giải thích để chỉnh sửa
  getAdminTestDetail: async (testId) => {
    const response = await apiClient.get(`/exam/admin/${testId}`);
    return response.data;
  },

  // --- Nhóm API đề thi riêng của lớp học (dành cho Giáo viên quản lý đề trong ClassroomsPage) ---
  getClassroomTests: async (classroomId, numberPage = 1, sizeOfPage = 50) => (
    await apiClient.get(`/exam/classrooms/${classroomId}/tests`, { params: { numberPage, sizeOfPage } })
  ).data,
  getClassroomTestDetail: async (classroomId, testId) => (
    await apiClient.get(`/exam/classrooms/${classroomId}/tests/${testId}`)
  ).data,
  createClassroomTest: async (classroomId, payload) => (
    await apiClient.post(`/exam/classrooms/${classroomId}/tests`, payload)
  ).data,
  updateClassroomTest: async (classroomId, testId, payload) => (
    await apiClient.put(`/exam/classrooms/${classroomId}/tests/${testId}`, payload)
  ).data,
  publishClassroomTest: async (classroomId, testId) => (
    await apiClient.patch(`/exam/classrooms/${classroomId}/tests/${testId}/publish`)
  ).data,
  deleteClassroomTest: async (classroomId, testId) => (
    await apiClient.delete(`/exam/classrooms/${classroomId}/tests/${testId}`)
  ).data,
  getAssignableClassroomTests: async (classroomId, numberPage = 1, sizeOfPage = 100) => (
    await apiClient.get(`/exam/classrooms/${classroomId}/tests/assignable`, { params: { numberPage, sizeOfPage } })
  ).data,

  // POST /api/exam/submit — nộp bài làm (kèm submissionKey chống nộp trùng), backend chấm điểm và trả về resultId
  submitExam: async (payload) => {
    const response = await apiClient.post('/exam/submit', payload);
    return response.data;
  },

  // --- Nhóm API phiên thi (Resumable Exam Session): tạo phiên, auto-save đáp án và hủy phiên ---
  startExamSession: async (payload) => (await apiClient.post('/exam/sessions', payload)).data,
  saveExamSessionAnswers: async (sessionId, answers) => (
    await apiClient.patch(`/exam/sessions/${sessionId}/answers`, { answers })
  ).data,
  cancelExamSession: async (sessionId) => (
    await apiClient.delete(`/exam/sessions/${sessionId}`)
  ).data,

  // Lấy lịch sử làm bài của user (có thể lọc theo testId trên trang CourseDetailPage hoặc lấy tất cả ở ProfilePage)
  getTestHistory: async (testId) => {
    const response = await apiClient.get('/exam/history', { params: testId ? { testId } : {} });
    return response.data;
  },

  // Lấy chi tiết bài làm đã nộp kèm đáp án đúng và giải thích (TestResultPage)
  getTestResultDetail: async (resultId) => {
    const response = await apiClient.get(`/exam/results/${resultId}`);
    return response.data;
  },

  // Giáo viên xem chi tiết bài làm của học viên trong bài tập lớp học
  getAssignmentResultDetail: async (resultId) => {
    const response = await apiClient.get(`/exam/assignment-results/${resultId}`);
    return response.data;
  },

  // GET /api/exam/{testID}/parts/{partID} — tải câu hỏi/cụm câu hỏi của 1 Part cụ thể để làm bài
  getTestPart: async (testId, partId) => {
    const response = await apiClient.get(`/exam/${testId}/parts/${partId}`);
    return response.data; // ApiResponse<PartForUserResponseDTO>
  },

  // --- Nhóm API CRUD đề thi cho Admin ---
  // POST /api/exam/create
  createTest: async (requestData) => {
    const response = await apiClient.post('/exam/create', requestData);
    return response.data; // ApiResponse<Void>
  },

  // PUT /api/exam/update/{testID}
  updateTest: async (testId, requestData) => {
    const response = await apiClient.put(`/exam/update/${testId}`, requestData);
    return response.data; // ApiResponse<Void>
  },

  // Cập nhật nhanh metadata (tên, mô tả, cờ VIP/giá...) mà không phải gửi lại toàn bộ cây câu hỏi
  updateTestMetadata: async (testId, requestData) => {
    const response = await apiClient.patch(`/exam/update/${testId}/metadata`, requestData);
    return response.data;
  },

  // PATCH /api/exam/{testID}/publish — xuất bản đề thi (chuyển sang PUBLISHED)
  publishTest: async (testId) => {
    const response = await apiClient.patch(`/exam/${testId}/publish`);
    return response.data; // ApiResponse<Void>
  },

  // PATCH /api/exam/{testID}/draft — thu hồi đề thi về bản nháp (chuyển sang DRAFT)
  draftTest: async (testId) => {
    const response = await apiClient.patch(`/exam/${testId}/draft`);
    return response.data; // ApiResponse<Void>
  },

  // DELETE /api/exam/delete/{testID} — xóa hẳn (nếu chưa có lượt làm) hoặc chuyển sang ARCHIVED (nếu đã có bài nộp)
  deleteTest: async (testId) => {
    const response = await apiClient.delete(`/exam/delete/${testId}`);
    return response.data; // ApiResponse<'DELETED' | 'ARCHIVED'>
  },

  // --- Bình luận dưới đề thi (CourseDetailPage) ---
  getTestComments: async (testId) => {
    const response = await apiClient.get(`/exam/${testId}/comments`);
    return response.data; // ApiResponse<CommentResponseDTO[]>
  },

  createTestComment: async (testId, content) => {
    const response = await apiClient.post(`/exam/${testId}/comments`, { content });
    return response.data; // ApiResponse<CommentResponseDTO>
  },

  updateTestComment: async (commentId, content) => {
    const response = await apiClient.put(`/exam/comments/${commentId}`, { content });
    return response.data; // ApiResponse<CommentResponseDTO>
  },

  deleteTestComment: async (commentId) => {
    const response = await apiClient.delete(`/exam/comments/${commentId}`);
    return response.data; // ApiResponse<String>
  },
};

