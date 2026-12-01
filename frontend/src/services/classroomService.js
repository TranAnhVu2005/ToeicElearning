/*
 * Service quản lý toàn bộ luồng Lớp học (/api/classrooms/**):
 * tạo/chỉnh sửa lớp, đổi mã mời, quản lý học viên, tài liệu PDF private (xem trước & tải về),
 * giao bài tập (đề TOEIC hoặc nộp bài PDF), chấm nhận xét, đăng bảng tin và mời qua Gmail.
 * Được dùng chính tại ClassroomsPage và các modal/tab con của lớp học.
 */
import apiClient from '../api/apiClient';

export const classroomService = {
  // Lấy danh sách lớp học mà user hiện tại làm giáo viên hoặc đang tham gia làm học viên
  getMine: async () => (await apiClient.get('/classrooms/mine')).data,
  // Giáo viên tạo lớp học mới
  create: async (className, description) => (await apiClient.post('/classrooms', { className, description })).data,
  // Giáo viên cập nhật tên/mô tả lớp học
  update: async (classroomId, className, description) =>
    (await apiClient.put(`/classrooms/${classroomId}`, { className, description })).data,
  // Tùy chỉnh giao diện thẻ lớp (màu chủ đạo, ảnh bìa...)
  customizeAppearance: async (classroomId, payload) =>
    (await apiClient.patch(`/classrooms/${classroomId}/appearance`, payload)).data,
  // Upload ảnh bìa lớp học qua /api/media/upload trước khi lưu URL vào appearance
  uploadBannerImage: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', 'Resource/toeic-learning/images');
    return (await apiClient.post('/media/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data;
  },
  // Giáo viên xoay vòng mã tham gia lớp mới (vô hiệu hóa mã cũ)
  rotateJoinCode: async (classroomId) => (await apiClient.post(`/classrooms/${classroomId}/join-code/rotate`)).data,
  // Học viên nhập mã lớp để tham gia
  join: async (classCode) => (await apiClient.post('/classrooms/join', { classCode })).data,
  // Lấy danh sách thành viên trong lớp (lọc theo status nếu truyền)
  getMembers: async (classroomId, status) => (await apiClient.get(`/classrooms/${classroomId}/members`, {
    params: status ? { status } : {},
  })).data,

  // --- Nhóm API tài liệu PDF private của lớp ---
  getMaterials: async (classroomId) => (await apiClient.get(`/classrooms/${classroomId}/materials`)).data,
  // Upload tài liệu PDF; notify=true sẽ gửi thông báo cho học viên; assignmentAttachment=true dùng cho file đính kèm bài tập
  uploadMaterial: async (classroomId, title, file, notify = true, assignmentAttachment = false) => {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('file', file);
    formData.append('notify', String(notify));
    formData.append('assignmentAttachment', String(assignmentAttachment));
    return (await apiClient.post(`/classrooms/${classroomId}/materials`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data;
  },
  // Lấy link tải về (attachment=true) hoặc link xem inline (attachment=false)
  getMaterialDownloadLink: async (classroomId, materialId) => (
    await apiClient.get(`/classrooms/${classroomId}/materials/${materialId}/download`)
  ).data,
  getMaterialPreviewLink: async (classroomId, materialId) => (
    await apiClient.get(`/classrooms/${classroomId}/materials/${materialId}/download`, {
      params: { attachment: false },
    })
  ).data,
  // Tải trực tiếp nhị phân PDF dưới dạng Blob (kèm JWT) để nhúng vào khung xem trước PDF trong app
  getMaterialPreviewBlob: async (classroomId, materialId) => (
    await apiClient.get(`/classrooms/${classroomId}/materials/${materialId}/preview`, {
      responseType: 'blob',
    })
  ).data,
  // Ẩn/xóa mềm tài liệu khỏi danh sách lớp
  hideMaterial: async (classroomId, materialId) => (
    await apiClient.delete(`/classrooms/${classroomId}/materials/${materialId}`)
  ).data,
  // Giáo viên thay đổi trạng thái thành viên (duyệt/chặn/xóa khỏi lớp)
  changeMemberStatus: async (classroomId, memberId, status) => (
    await apiClient.patch(`/classrooms/${classroomId}/members/${memberId}`, { status })
  ).data,

  // --- Nhóm API bài tập (Assignment) & bài nộp ---
  getAssignments: async (classroomId) => (await apiClient.get(`/classrooms/${classroomId}/assignments`)).data,
  // Lấy danh sách đề thi có thể giao cho lớp (đề công khai + đề riêng của lớp)
  getAssignableTests: async (classroomId) => (await apiClient.get(`/exam/classrooms/${classroomId}/tests/assignable`, { params: { numberPage: 1, sizeOfPage: 100 } })).data,
  createAssignment: async (classroomId, payload) => (await apiClient.post(`/classrooms/${classroomId}/assignments`, payload)).data,
  updateAssignment: async (assignmentId, payload) => (await apiClient.patch(`/classrooms/assignments/${assignmentId}`, payload)).data,
  archiveAssignment: async (assignmentId) => (await apiClient.delete(`/classrooms/assignments/${assignmentId}`)).data,
  // Giáo viên xem danh sách bài nộp theo bài tập (hỗ trợ sắp xếp theo tên, điểm, thời gian nộp)
  getAssignmentSubmissions: async (assignmentId, sortBy = 'name', direction = 'ASC') => (
    await apiClient.get(`/classrooms/assignments/${assignmentId}/submissions`, { params: { sortBy, direction } })
  ).data,
  getAssignmentSummary: async (assignmentId) => (
    await apiClient.get(`/classrooms/assignments/${assignmentId}/summary`)
  ).data,
  // Giáo viên ghi nhận xét cho bài làm trắc nghiệm đã nộp
  addAssignmentFeedback: async (resultId, comment) => (
    await apiClient.patch(`/classrooms/assignments/submissions/${resultId}/feedback`, { comment })
  ).data,

  // --- Nhóm API bài tập dạng nộp file PDF ---
  submitPdfAssignment: async (assignmentId, file, note = '') => {
    const formData = new FormData();
    formData.append('file', file);
    if (note && note.trim()) formData.append('note', note.trim());
    return (await apiClient.post(`/classrooms/assignments/${assignmentId}/pdf-submissions`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })).data;
  },
  getPdfSubmissionDownloadLink: async (submissionId) => (
    await apiClient.get(`/classrooms/assignments/pdf-submissions/${submissionId}/download`)
  ).data,
  getPdfSubmissionPreviewLink: async (submissionId) => (
    await apiClient.get(`/classrooms/assignments/pdf-submissions/${submissionId}/download`, {
      params: { attachment: false },
    })
  ).data,
  getPdfSubmissionPreviewBlob: async (submissionId) => (
    await apiClient.get(`/classrooms/assignments/pdf-submissions/${submissionId}/preview`, {
      responseType: 'blob',
    })
  ).data,
  // Giáo viên chấm điểm (cho phép null nếu chỉ nhận xét) và gửi feedback cho bài nộp PDF
  gradePdfSubmission: async (submissionId, score, comment) => (
    await apiClient.patch(`/classrooms/assignments/pdf-submissions/${submissionId}/feedback`, {
      score: score === '' || score == null ? null : Number(score),
      comment,
    })
  ).data,

  // Đăng thông báo lên bảng tin lớp (backend tự gửi thông báo + Gmail tới học viên)
  postAnnouncement: async (classroomId, title, content) => (
    await apiClient.post(`/classrooms/${classroomId}/announcements`, { title, content })
  ).data,
  // Gửi lời mời tham gia lớp qua danh sách Gmail
  inviteStudents: async (classroomId, emails, message) => (
    await apiClient.post(`/classrooms/${classroomId}/invitations`, { emails, message })
  ).data,
};
