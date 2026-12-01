package com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.ClassMemberResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.ClassroomInvitationResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.ClassroomResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.AssignmentResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.AssignmentSubmissionResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.AssignmentSummaryResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.MaterialDownloadResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.dto.MaterialResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.AssignmentFeedbackRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.AssignmentRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.ChangeClassMemberStatusRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.ClassroomAnnouncementRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.CreateClassroomRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.CustomizeClassroomRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.InviteStudentsRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.request.JoinClassroomRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.service.ClassroomService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.service.AssignmentService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.classroom.service.MaterialService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.service.LoginRateLimitService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.security.access.prepost.PreAuthorize;
import jakarta.servlet.http.HttpServletRequest;

import java.util.List;

/**
 * Controller tiếp nhận toàn bộ API của module lớp học (/api/classrooms/**):
 * quản lý lớp, giao diện, thành viên, lời mời Gmail, bảng tin, tài liệu PDF và bài tập (Đề thi / PDF).
 */
@RestController
@RequestMapping("/api/classrooms")
@RequiredArgsConstructor
public class ClassRoomController {
    private final ClassroomService classroomService;
    private final AssignmentService assignmentService;
    private final MaterialService materialService;
    private final LoginRateLimitService rateLimitService;

    /** Lấy danh sách tài liệu PDF chung của lớp (đã lọc bỏ tệp đính kèm riêng của bài tập). */
    @GetMapping("/{classroomId}/materials")
    @PreAuthorize("hasAnyRole('TEACHER', 'USER')")
    public ResponseEntity<ApiResponse<List<MaterialResponse>>> getMaterials(
            @AuthenticationPrincipal User currentUser, @PathVariable String classroomId) {
        return ResponseEntity.ok(ApiResponse.success(materialService.list(currentUser, classroomId)));
    }

    /** Giáo viên tải PDF private lên lớp; giới hạn tần suất upload và hỗ trợ tách riêng tệp đính kèm bài tập. */
    @PostMapping(value = "/{classroomId}/materials", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<MaterialResponse>> uploadMaterial(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @RequestParam("title") String title,
            @RequestParam("file") MultipartFile file,
            @RequestParam(name = "notify", defaultValue = "true") boolean notify,
            @RequestParam(name = "assignmentAttachment", defaultValue = "false") boolean assignmentAttachment,
            HttpServletRequest httpRequest) {
        String clientIp = httpRequest.getRemoteAddr();
        rateLimitService.checkAllowed("class-pdf-upload", clientIp, currentUser.getId(), 30, 10);
        rateLimitService.recordAttempt("class-pdf-upload", clientIp, currentUser.getId(), 30, 10);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Tải tài liệu lớp thành công",
                materialService.upload(currentUser, classroomId, title, file, notify, assignmentAttachment)));
    }

    /** Tạo URL ký tạm thời (5 phút) trên Cloudinary để tải hoặc xem tài liệu PDF. */
    @GetMapping("/{classroomId}/materials/{materialId}/download")
    @PreAuthorize("hasAnyRole('TEACHER', 'USER')")
    public ResponseEntity<ApiResponse<MaterialDownloadResponse>> createMaterialDownloadLink(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @PathVariable String materialId,
            @RequestParam(name = "attachment", defaultValue = "true") boolean attachment) {
        return ResponseEntity.ok(ApiResponse.success(
                materialService.createDownloadLink(currentUser, classroomId, materialId, attachment)));
    }

    /** Stream trực tiếp nội dung PDF qua backend (Content-Disposition: inline) để hiển thị xem trước trên trình duyệt. */
    @GetMapping(value = "/{classroomId}/materials/{materialId}/preview", produces = MediaType.APPLICATION_PDF_VALUE)
    @PreAuthorize("hasAnyRole('TEACHER', 'USER')")
    public ResponseEntity<byte[]> previewMaterial(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @PathVariable String materialId) {
        MaterialService.MaterialPreviewContent content =
                materialService.loadPreviewContent(currentUser, classroomId, materialId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header("Content-Disposition", "inline; filename=\"" + content.fileName().replace("\"", "") + "\"")
                .body(content.bytes());
    }

    /** Giáo viên xóa vĩnh viễn tài liệu khỏi lớp và dọn tệp PDF trên Cloudinary. */
    @DeleteMapping("/{classroomId}/materials/{materialId}")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<Void>> hideMaterial(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @PathVariable String materialId) {
        materialService.hide(currentUser, classroomId, materialId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa tài liệu và tệp lưu trữ trên hệ thống"));
    }

    /** Giáo viên tạo lớp học mới và nhận mã lớp 8 ký tự ngẫu nhiên. */
    @PostMapping
    public ResponseEntity<ApiResponse<ClassroomResponse>> createClassroom(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody CreateClassroomRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Tạo lớp học thành công", classroomService.createClassroom(currentUser, request)));
    }

    /** Giáo viên chủ lớp cập nhật tên và mô tả lớp học. */
    @PutMapping("/{classroomId}")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<ClassroomResponse>> updateClassroom(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @Valid @RequestBody CreateClassroomRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật lớp học thành công",
                classroomService.updateClassroom(currentUser, classroomId, request)));
    }

    /** Giáo viên tùy chỉnh màu chủ đề và ảnh bìa cho lớp học. */
    @PatchMapping("/{classroomId}/appearance")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<ClassroomResponse>> customizeAppearance(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @Valid @RequestBody CustomizeClassroomRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã lưu giao diện lớp học",
                classroomService.customizeAppearance(currentUser, classroomId, request)));
    }

    /** Đổi mã tham gia lớp học mới; mã cũ lập tức hết hiệu lực nhưng thành viên hiện tại vẫn giữ nguyên. */
    @PostMapping("/{classroomId}/join-code/rotate")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<ClassroomResponse>> rotateJoinCode(
            @AuthenticationPrincipal User currentUser, @PathVariable String classroomId) {
        return ResponseEntity.ok(ApiResponse.success("Đã đổi mã tham gia; mã cũ không còn hiệu lực",
                classroomService.rotateJoinCode(currentUser, classroomId)));
    }

    /** Đăng thông báo lên bảng tin lớp học, phát thông báo in-app và gửi email tới học viên đã duyệt. */
    @PostMapping("/{classroomId}/announcements")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<Integer>> postAnnouncement(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @Valid @RequestBody ClassroomAnnouncementRequest request) {
        int count = classroomService.postAnnouncement(currentUser, classroomId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Đã đăng thông báo lên bảng tin và gửi tới " + count + " học viên trong lớp", count));
    }

    /** Mời hàng loạt học viên qua Gmail (tự duyệt nếu đã có tài khoản học viên và gửi thư mời HTML). */
    @PostMapping("/{classroomId}/invitations")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<ClassroomInvitationResponse>> inviteStudents(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @Valid @RequestBody InviteStudentsRequest request) {
        ClassroomInvitationResponse result = classroomService.inviteStudentsByEmail(currentUser, classroomId, request);
        String msg = "Đã gửi lời mời tới " + result.getEmailedCount() + " địa chỉ Gmail"
                + (result.getAutoApprovedCount() > 0 ? " (tự động duyệt " + result.getAutoApprovedCount() + " học viên đã có tài khoản)" : "");
        return ResponseEntity.ok(ApiResponse.success(msg, result));
    }

    /** Lấy danh sách lớp học của tôi (lớp sở hữu nếu là TEACHER, lớp đã tham gia/chờ duyệt nếu là USER). */
    @GetMapping("/mine")
    public ResponseEntity<ApiResponse<List<ClassroomResponse>>> getMyClassrooms(
            @AuthenticationPrincipal User currentUser) {
        return ResponseEntity.ok(ApiResponse.success(classroomService.getMyClassrooms(currentUser)));
    }

    /** Học viên gửi yêu cầu tham gia lớp theo mã lớp 8 ký tự (trạng thái khởi tạo là PENDING). */
    @PostMapping("/join")
    public ResponseEntity<ApiResponse<ClassroomResponse>> joinClassroom(
            @AuthenticationPrincipal User currentUser,
            @Valid @RequestBody JoinClassroomRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Yêu cầu tham gia lớp đã được ghi nhận",
                classroomService.joinClassroom(currentUser, request)));
    }

    /** Giáo viên xem danh sách thành viên trong lớp (có thể lọc theo PENDING/APPROVED/BLOCKED/REMOVED). */
    @GetMapping("/{classroomId}/members")
    public ResponseEntity<ApiResponse<List<ClassMemberResponse>>> getMembers(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @RequestParam(required = false) String status) {
        return ResponseEntity.ok(ApiResponse.success(
                classroomService.getMembers(currentUser, classroomId, status)));
    }

    /** Giáo viên duyệt, khóa hoặc xóa thành viên khỏi lớp. */
    @PatchMapping("/{classroomId}/members/{memberId}")
    public ResponseEntity<ApiResponse<ClassMemberResponse>> changeMemberStatus(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @PathVariable String memberId,
            @Valid @RequestBody ChangeClassMemberStatusRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thành viên thành công",
                classroomService.changeMemberStatus(currentUser, classroomId, memberId, request)));
    }

    /** Giáo viên giao bài tập mới (Đề thi TOEIC hoặc Tệp PDF). */
    @PostMapping("/{classroomId}/assignments")
    public ResponseEntity<ApiResponse<AssignmentResponse>> createAssignment(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String classroomId,
            @Valid @RequestBody AssignmentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Giao bài tập thành công",
                assignmentService.create(currentUser, classroomId, request)));
    }

    /** Lấy danh sách bài tập đang mở của lớp (kèm tiến độ nộp của chính học viên nếu người gọi là USER). */
    @GetMapping("/{classroomId}/assignments")
    public ResponseEntity<ApiResponse<List<AssignmentResponse>>> getClassAssignments(
            @AuthenticationPrincipal User currentUser, @PathVariable String classroomId) {
        return ResponseEntity.ok(ApiResponse.success(
                assignmentService.getClassAssignments(currentUser, classroomId)));
    }

    /** Giáo viên cập nhật nội dung hoặc hạn nộp bài tập (gửi email nếu hạn nộp thay đổi). */
    @PatchMapping("/assignments/{assignmentId}")
    public ResponseEntity<ApiResponse<AssignmentResponse>> updateAssignment(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String assignmentId,
            @Valid @RequestBody AssignmentRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Cập nhật bài tập thành công",
                assignmentService.update(currentUser, assignmentId, request)));
    }

    /** Giáo viên xóa vĩnh viễn bài tập và dọn các tệp PDF liên quan trên Cloudinary (giữ nguyên lịch sử thi). */
    @DeleteMapping("/assignments/{assignmentId}")
    public ResponseEntity<ApiResponse<Void>> archiveAssignment(
            @AuthenticationPrincipal User currentUser, @PathVariable String assignmentId) {
        assignmentService.archive(currentUser, assignmentId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa bài tập và các tệp PDF liên quan"));
    }

    /** Giáo viên xem bảng theo dõi bài nộp của toàn bộ học viên APPROVED (sắp xếp theo tên hoặc điểm). */
    @GetMapping("/assignments/{assignmentId}/submissions")
    public ResponseEntity<ApiResponse<List<AssignmentSubmissionResponse>>> getAssignmentSubmissions(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String assignmentId,
            @RequestParam(required = false) String sortBy,
            @RequestParam(required = false) String direction) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getSubmissions(
                currentUser, assignmentId, sortBy, direction)));
    }

    /** Thống kê tổng hợp số lượng đã nộp, nộp trễ, quá hạn, đã chấm và điểm trung bình của bài tập. */
    @GetMapping("/assignments/{assignmentId}/summary")
    public ResponseEntity<ApiResponse<AssignmentSummaryResponse>> getAssignmentSummary(
            @AuthenticationPrincipal User currentUser, @PathVariable String assignmentId) {
        return ResponseEntity.ok(ApiResponse.success(assignmentService.getSummary(currentUser, assignmentId)));
    }

    /** Giáo viên gửi nhận xét cho bài làm Đề thi TOEIC của học viên. */
    @PatchMapping("/assignments/submissions/{resultId}/feedback")
    public ResponseEntity<ApiResponse<String>> addAssignmentFeedback(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String resultId,
            @Valid @RequestBody AssignmentFeedbackRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã lưu nhận xét và thông báo học sinh",
                assignmentService.addFeedback(currentUser, resultId, request.getComment())));
    }

    /** Học viên nộp hoặc nộp lại bài tập dạng PDF (có giới hạn tần suất upload và kiểm tra hạn nộp). */
    @PostMapping(value = "/assignments/{assignmentId}/pdf-submissions", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('USER')")
    public ResponseEntity<ApiResponse<AssignmentResponse>> submitPdfAssignment(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String assignmentId,
            @RequestParam("file") MultipartFile file,
            @RequestParam(name = "note", required = false) String note,
            HttpServletRequest httpRequest) {
        String clientIp = httpRequest.getRemoteAddr();
        rateLimitService.checkAllowed("assignment-pdf-submit", clientIp, currentUser.getId(), 20, 10);
        rateLimitService.recordAttempt("assignment-pdf-submit", clientIp, currentUser.getId(), 20, 10);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(
                "Đã nộp bài tập PDF thành công",
                assignmentService.submitPdfAssignment(currentUser, assignmentId, file, note)));
    }

    /** Tạo link tải ký 5 phút trên Cloudinary cho bài nộp PDF (chỉ giáo viên chủ lớp hoặc chính học viên đã nộp). */
    @GetMapping("/assignments/pdf-submissions/{submissionId}/download")
    @PreAuthorize("hasAnyRole('TEACHER', 'USER')")
    public ResponseEntity<ApiResponse<MaterialDownloadResponse>> downloadPdfSubmission(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String submissionId,
            @RequestParam(name = "attachment", defaultValue = "true") boolean attachment) {
        return ResponseEntity.ok(ApiResponse.success(
                assignmentService.createPdfSubmissionDownloadLink(currentUser, submissionId, attachment)));
    }

    /** Stream trực tiếp tệp bài nộp PDF qua backend (inline) để xem trước trong trình duyệt. */
    @GetMapping(value = "/assignments/pdf-submissions/{submissionId}/preview", produces = MediaType.APPLICATION_PDF_VALUE)
    @PreAuthorize("hasAnyRole('TEACHER', 'USER')")
    public ResponseEntity<byte[]> previewPdfSubmission(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String submissionId) {
        MaterialService.MaterialPreviewContent content =
                assignmentService.loadPdfSubmissionPreviewContent(currentUser, submissionId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header("Content-Disposition", "inline; filename=\"" + content.fileName().replace("\"", "") + "\"")
                .body(content.bytes());
    }

    /** Giáo viên chấm điểm (0–990, tùy chọn) và gửi nhận xét cho bài nộp PDF của học viên. */
    @PatchMapping("/assignments/pdf-submissions/{submissionId}/feedback")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<String>> gradePdfSubmission(
            @AuthenticationPrincipal User currentUser,
            @PathVariable String submissionId,
            @Valid @RequestBody AssignmentFeedbackRequest request) {
        return ResponseEntity.ok(ApiResponse.success("Đã lưu điểm và nhận xét cho học viên",
                assignmentService.gradePdfSubmission(currentUser, submissionId, request.getScore(), request.getComment())));
    }
}
