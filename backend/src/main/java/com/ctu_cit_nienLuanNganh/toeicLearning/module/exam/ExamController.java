package com.ctu_cit_nienLuanNganh.toeicLearning.module.exam;

import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.ApiViews;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.PageParams;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.dto.PageResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TestStatus;
import com.ctu_cit_nienLuanNganh.toeicLearning.common.enums.TestCatalogCategory;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Test;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.SubmitExamResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.TestHistoryResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.TestResultDetailResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.TestAccessResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.DictationResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.ExamSessionResponse;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.PartForUserResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.dto.CommentResponseDTO;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request.CreateTestRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request.CreateCommentRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request.TestMetadataRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request.SubmitExamAnswer;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request.StartExamSessionRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.request.SaveExamSessionAnswersRequest;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.exam.service.ExamService;
import com.ctu_cit_nienLuanNganh.toeicLearning.module.auth.service.LoginRateLimitService;
import com.fasterxml.jackson.annotation.JsonView;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;

/**
 * Controller tiếp nhận toàn bộ API của module exam dưới prefix /api/exam:
 * - Nhóm catalog & xem đề cho học viên (dùng @JsonView để ẩn câu hỏi ở catalog và ẩn correctAnswer khi đang thi).
 * - Nhóm quản trị đề hệ thống (ROLE_ADMIN) và đề riêng theo lớp học (ROLE_TEACHER).
 * - Nhóm phiên làm bài (ExamSession), nộp bài chấm điểm, xem lịch sử/review, Dictation và bình luận đề.
 */
@RestController
@RequestMapping("/api/exam")
@RequiredArgsConstructor
public class ExamController {
    private final ExamService examService;
    private final LoginRateLimitService rateLimitService;

    /** Lấy danh sách đề hệ thống PUBLISHED cho trang khóa học; lọc theo category (ALL/FULL/LISTENING/READING), từ khóa và VIP. */
    @GetMapping("/list")
    @JsonView(ApiViews.Public.class)
    public ResponseEntity<ApiResponse<PageResponse<Test>>> getFullTest(
            @ModelAttribute PageParams pageParams,
            @RequestParam(defaultValue = "ALL") TestCatalogCategory category,
            @RequestParam(required = false) Boolean isVip,
            HttpServletRequest httpRequest){
        limit("exam-catalog", httpRequest, null, 120, 0);
        PageResponse<Test> testLists = examService.getFullTest(pageParams, TestStatus.PUBLISHED, category, isVip);
        return  ResponseEntity
                .ok(ApiResponse.success("Lấy danh sách tất cả các test thành công",testLists));
    }

    /** Lấy danh sách đề hệ thống cho màn hình quản trị (ADMIN), tách theo trạng thái DRAFT hoặc PUBLISHED. */
    @GetMapping("/admin/list")
    @PreAuthorize("hasRole('ADMIN')")
    @JsonView(ApiViews.Admin.class)
    public ResponseEntity<ApiResponse<PageResponse<Test>>> getAdminTests(
            @ModelAttribute PageParams pageParams,
            @RequestParam TestStatus status) {
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách đề quản trị thành công",
                examService.getAdminTests(pageParams, status)));
    }

    /** Trả chi tiết đề cho phòng thi; service tự kiểm tra quyền VIP/lớp học và dùng View ExamDetail để không lộ đáp án đúng. */
    @GetMapping("/{testID}")
    @JsonView(ApiViews.ExamDetail.class)
    public ResponseEntity<ApiResponse<Test>> getDetailTest(@PathVariable String testID,
                                                            @AuthenticationPrincipal User currentUser,
                                                            HttpServletRequest httpRequest){
        limit("exam-detail", httpRequest, currentUser, 60, 30);
        Test test = examService.getTestDetail(testID, currentUser);
        return ResponseEntity
                .ok(ApiResponse.success("Xem chi tiết test",test));
    }

    /** Kiểm tra metadata và cờ hasAccess (miễn phí, đã mua VIP hay thuộc lớp đã duyệt) trước khi mở tab làm bài. */
    @GetMapping("/{testID}/access")
    public ResponseEntity<ApiResponse<TestAccessResponse>> getTestAccess(
            @PathVariable String testID, @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest) {
        limit("exam-access", httpRequest, currentUser, 120, 60);
        return ResponseEntity.ok(ApiResponse.success(examService.getTestAccess(testID, currentUser)));
    }

    /** Trả các cụm Listening Part 1–4 kèm transcript/translation cho chế độ nghe chép chính tả (không kèm câu hỏi và đáp án). */
    @GetMapping("/{testID}/dictation")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<DictationResponseDTO>> getDictationData(
            @PathVariable String testID,
            @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest) {
        limit("exam-dictation", httpRequest, currentUser, 60, 30);
        return ResponseEntity.ok(ApiResponse.success("Lấy nội dung luyện chép chính tả thành công",
                examService.getDictationData(testID, currentUser)));
    }

    /** Tải nội dung 1 Part cụ thể để luyện tập; kiểm tra quyền đề VIP/lớp ở service và ẩn đáp án bằng View ExamDetail. */
    @GetMapping("/{testID}/parts/{partID}") // Định nghĩa rõ ràng đường dẫn lấy part của test
    @JsonView(ApiViews.ExamDetail.class)
    public ResponseEntity<ApiResponse<PartForUserResponseDTO>> getPart(
            @PathVariable String testID,
            @PathVariable String partID,
            @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest
    ){
        limit("exam-part", httpRequest, currentUser, 60, 30);
        PartForUserResponseDTO result = examService.getPart(testID, partID, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Lấy part thành công", result));
    }

    /** Trả toàn bộ đề hệ thống (kể cả correctAnswer và explanation) cho Admin mở trình soạn thảo chỉnh sửa đề. */
    @GetMapping("/admin/{testID}")
    @PreAuthorize("hasRole('ADMIN')")
    @JsonView(ApiViews.Admin.class)
    public ResponseEntity<ApiResponse<Test>> getAdminTestDetail(@PathVariable String testID) {
        return ResponseEntity.ok(ApiResponse.success("Xem chi tiết đề quản trị", examService.getAdminTestDetail(testID)));
    }

    /** Liệt kê danh sách đề riêng thuộc một lớp học do giáo viên hiện tại sở hữu. */
    @GetMapping("/classrooms/{classroomId}/tests")
    @PreAuthorize("hasRole('TEACHER')")
    @JsonView(ApiViews.Public.class)
    public ResponseEntity<ApiResponse<PageResponse<Test>>> getClassroomTests(
            @AuthenticationPrincipal User teacher, @PathVariable String classroomId,
            @ModelAttribute PageParams pageParams) {
        return ResponseEntity.ok(ApiResponse.success(examService.getClassroomTests(teacher, classroomId, pageParams)));
    }

    /** Lấy chi tiết đầy đủ của đề riêng trong lớp (gồm đáp án/giải thích) để giáo viên chỉnh sửa. */
    @GetMapping("/classrooms/{classroomId}/tests/{testId}")
    @PreAuthorize("hasRole('TEACHER')")
    @JsonView(ApiViews.Admin.class)
    public ResponseEntity<ApiResponse<Test>> getClassroomTestDetail(
            @AuthenticationPrincipal User teacher, @PathVariable String classroomId, @PathVariable String testId) {
        return ResponseEntity.ok(ApiResponse.success(examService.getClassroomTestDetail(teacher, classroomId, testId)));
    }

    /** Lấy danh sách đề có thể giao bài tập trong lớp (gồm đề hệ thống PUBLISHED không VIP và đề PUBLISHED của chính lớp). */
    @GetMapping("/classrooms/{classroomId}/tests/assignable")
    @PreAuthorize("hasRole('TEACHER')")
    @JsonView(ApiViews.Public.class)
    public ResponseEntity<ApiResponse<PageResponse<Test>>> getAssignableTests(
            @AuthenticationPrincipal User teacher, @PathVariable String classroomId,
            @ModelAttribute PageParams pageParams) {
        return ResponseEntity.ok(ApiResponse.success(examService.getAssignableTests(teacher, classroomId, pageParams)));
    }

    /** Giáo viên tạo đề riêng cho lớp (trả về testId vừa tạo để studio chuyển ngay sang chế độ edit khi lưu nháp). */
    @PostMapping("/classrooms/{classroomId}/tests")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<String>> createClassroomTest(
            @AuthenticationPrincipal User teacher, @PathVariable String classroomId,
            @Valid @RequestBody CreateTestRequest request) {
        String createdId = examService.createClassroomTest(teacher, classroomId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Đã tạo đề riêng cho lớp", createdId));
    }

    /** Giáo viên cập nhật tại chỗ nội dung đề riêng của lớp để giữ nguyên ID câu hỏi cho các bài đã nộp. */
    @PutMapping("/classrooms/{classroomId}/tests/{testId}")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<Void>> updateClassroomTest(
            @AuthenticationPrincipal User teacher, @PathVariable String classroomId, @PathVariable String testId,
            @Valid @RequestBody CreateTestRequest request) {
        examService.updateClassroomTest(teacher, classroomId, testId, request);
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật đề riêng của lớp"));
    }

    /** Giáo viên phát hành đề riêng của lớp sau khi pass bước kiểm tra media private và cấu trúc câu hỏi TOEIC. */
    @PatchMapping("/classrooms/{classroomId}/tests/{testId}/publish")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<Void>> publishClassroomTest(
            @AuthenticationPrincipal User teacher, @PathVariable String classroomId, @PathVariable String testId) {
        examService.publishClassroomTest(teacher, classroomId, testId);
        return ResponseEntity.ok(ApiResponse.success("Đã phát hành đề trong lớp"));
    }

    /** Giáo viên xóa đề riêng của lớp (từ chối nếu đã có kết quả, giao bài tập hoặc phiên thi đang active). */
    @DeleteMapping("/classrooms/{classroomId}/tests/{testId}")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<Void>> deleteClassroomTest(
            @AuthenticationPrincipal User teacher, @PathVariable String classroomId, @PathVariable String testId) {
        examService.deleteClassroomTest(teacher, classroomId, testId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa đề riêng khỏi lớp"));
    }

    /** Nộp bài thi: chấm điểm phía server từ sessionId + submissionKey (idempotent) và lưu kết quả/cập nhật streak. */
    @PostMapping("/submit")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SubmitExamResponseDTO>> submitExam(
            @AuthenticationPrincipal User currentUser, @Valid @RequestBody SubmitExamAnswer request,
            HttpServletRequest httpRequest) {
        limit("exam-submit", httpRequest, currentUser, 30, 15);
        return ResponseEntity.ok(ApiResponse.success("Nộp bài thành công", examService.submitExam(currentUser, request)));
    }

    /** Bắt đầu phiên làm bài mới hoặc nối tiếp phiên ACTIVE hiện có cùng phạm vi (khi F5/reload trình duyệt). */
    @PostMapping("/sessions")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ExamSessionResponse>> startExamSession(
            @AuthenticationPrincipal User currentUser, @Valid @RequestBody StartExamSessionRequest request,
            HttpServletRequest httpRequest) {
        limit("exam-session-start", httpRequest, currentUser, 30, 15);
        return ResponseEntity.ok(ApiResponse.success("Phiên làm bài đã sẵn sàng",
                examService.startExamSession(currentUser, request)));
    }

    /** Autosave đáp án nháp trong phiên làm bài; cho phép ngưỡng rate limit cao (600/15 phút) để theo kịp thao tác chọn đáp án. */
    @PatchMapping("/sessions/{sessionId}/answers")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<ExamSessionResponse>> saveExamSessionAnswers(
            @AuthenticationPrincipal User currentUser, @PathVariable String sessionId,
            @Valid @RequestBody SaveExamSessionAnswersRequest request, HttpServletRequest httpRequest) {
        limit("exam-session-save", httpRequest, currentUser, 600, 600);
        return ResponseEntity.ok(ApiResponse.success("Đã lưu đáp án nháp",
                examService.saveExamSessionAnswers(currentUser, sessionId, request)));
    }

    /** Hủy bỏ phiên làm bài và xóa nháp khi người dùng chủ động rời phòng thi mà không nộp bài. */
    @DeleteMapping("/sessions/{sessionId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<Void>> cancelExamSession(
            @AuthenticationPrincipal User currentUser, @PathVariable String sessionId,
            HttpServletRequest httpRequest) {
        limit("exam-session-cancel", httpRequest, currentUser, 60, 30);
        examService.cancelExamSession(currentUser, sessionId);
        return ResponseEntity.ok(ApiResponse.success("Đã hủy phiên làm bài"));
    }

    /** Lấy lịch sử làm bài của người dùng hiện tại (có thể lọc theo testId). */
    @GetMapping("/history")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<java.util.List<TestHistoryResponseDTO>>> getTestHistory(
            @AuthenticationPrincipal User currentUser, @RequestParam(required = false) String testId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy lịch sử làm bài thành công", examService.getTestHistory(currentUser, testId)));
    }

    /** Lấy chi tiết từng câu, đáp án đúng và giải thích của một bài làm thuộc sở hữu người dùng hiện tại. */
    @GetMapping("/results/{resultId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<TestResultDetailResponseDTO>> getTestResultDetail(
            @AuthenticationPrincipal User currentUser, @PathVariable String resultId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy chi tiết bài làm thành công", examService.getTestResultDetail(currentUser, resultId)));
    }

    /** Cho phép giáo viên chủ nhiệm xem chi tiết bài làm của học viên nộp vào bài tập lớp mình. */
    @GetMapping("/assignment-results/{resultId}")
    @PreAuthorize("hasRole('TEACHER')")
    public ResponseEntity<ApiResponse<TestResultDetailResponseDTO>> getAssignmentResultDetail(
            @AuthenticationPrincipal User currentUser, @PathVariable String resultId) {
        return ResponseEntity.ok(ApiResponse.success("Lấy bài nộp của lớp thành công",
                examService.getAssignmentResultDetail(currentUser, resultId)));
    }

    /** Admin tạo đề hệ thống mới (trả về testId để editor chuyển ngay sang chế độ edit khi lưu nháp). */
    @PostMapping("/create")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> createFullTest(
            @AuthenticationPrincipal User admin, @Valid @RequestBody CreateTestRequest request){
        String createdId = examService.createFullTest(admin, request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo đề thi thành công", createdId));
    }

    /** Admin cập nhật toàn bộ cấu trúc đề hệ thống (giữ nguyên ID các câu hỏi cũ để không gãy dữ liệu xem lại bài). */
    @PutMapping("/update/{testID}")
    @PreAuthorize("hasRole('ADMIN')")
    public  ResponseEntity<ApiResponse<Void>> updateTest(
            @AuthenticationPrincipal User admin,
            @PathVariable  String testID,
            @Valid @RequestBody CreateTestRequest request){
        examService.updateFullTest(admin, testID, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật đề thi thành công"));
    }

    /** Admin cập nhật nhanh tên đề, ảnh bìa, trạng thái và giá VIP mà không cần gửi lại 200 câu hỏi. */
    @PatchMapping("/update/{testID}/metadata")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> updateTestMetadata(
            @AuthenticationPrincipal User admin,
            @PathVariable String testID,
            @Valid @RequestBody TestMetadataRequest request) {
        examService.updateFullTestMetadata(admin, testID, request);
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật tên và ảnh bìa đề thi"));
    }

    /** Admin xuất bản đề hệ thống sang PUBLISHED sau khi kiểm tra hợp lệ toàn bộ nội dung Part 1–7. */
    @PatchMapping("/{testID}/publish")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> publishTest(
            @AuthenticationPrincipal User admin, @PathVariable String testID) {
        examService.publishTest(admin, testID);
        return ResponseEntity.ok(ApiResponse.success("Xuất bản đề thi thành công"));
    }

    /** Admin gỡ đề hệ thống về bản nháp (DRAFT) để ẩn khỏi catalog mà vẫn giữ dữ liệu lịch sử. */
    @PatchMapping("/{testID}/draft")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> draftTest(
            @AuthenticationPrincipal User admin, @PathVariable String testID) {
        examService.draftTest(admin, testID);
        return ResponseEntity.ok(ApiResponse.success("Chuyển đề thi về bản nháp thành công"));
    }

    /** Admin xóa đề hệ thống: trả ARCHIVED (đưa về DRAFT) nếu đã có dữ liệu tham chiếu, ngược lại xóa cứng (DELETED). */
    @DeleteMapping("/delete/{testID}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> deleteFullTest(
            @AuthenticationPrincipal User admin, @PathVariable String testID)
    {
        boolean archived = examService.deleteFullTest(admin, testID);
        return ResponseEntity.ok(ApiResponse.success(archived
                ? "Đề đã có lịch sử và được chuyển về bản nháp để giữ dữ liệu review"
                : "Xóa đề thi thành công", archived ? "ARCHIVED" : "DELETED"));
    }

    /** Lấy danh sách bình luận công khai của một đề thi (mới nhất trước). */
    @GetMapping("/{testID}/comments")
    public ResponseEntity<ApiResponse<List<CommentResponseDTO>>> getComments(
            @PathVariable String testID,
            HttpServletRequest httpRequest) {
        limit("exam-comments-get", httpRequest, null, 120, 0);
        List<CommentResponseDTO> comments = examService.getCommentsByTestId(testID);
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách bình luận thành công", comments));
    }

    /** Người dùng đã đăng nhập (không bị khóa) gửi bình luận mới vào tab Thảo luận của đề thi. */
    @PostMapping("/{testID}/comments")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<CommentResponseDTO>> addComment(
            @PathVariable String testID,
            @Valid @RequestBody CreateCommentRequest request,
            @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest) {
        limit("exam-comment-add", httpRequest, currentUser, 60, 30);
        CommentResponseDTO created = examService.addComment(testID, request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Gửi bình luận thành công", created));
    }

    /** Sửa bình luận (chỉ tác giả hoặc ADMIN). */
    @PutMapping("/comments/{commentId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<CommentResponseDTO>> updateComment(
            @PathVariable String commentId,
            @Valid @RequestBody CreateCommentRequest request,
            @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest) {
        limit("exam-comment-update", httpRequest, currentUser, 60, 30);
        CommentResponseDTO updated = examService.updateComment(commentId, request, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật bình luận thành công", updated));
    }

    /** Xóa bình luận (tác giả tự xóa hoặc ADMIN xóa kiểm duyệt kèm gửi thông báo cho tác giả). */
    @DeleteMapping("/comments/{commentId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<String>> deleteComment(
            @PathVariable String commentId,
            @AuthenticationPrincipal User currentUser,
            HttpServletRequest httpRequest) {
        limit("exam-comment-delete", httpRequest, currentUser, 60, 30);
        examService.deleteComment(commentId, currentUser);
        return ResponseEntity.ok(ApiResponse.success("Xóa bình luận thành công", "DELETED"));
    }

    /** Kiểm tra và ghi nhận lượt gọi API theo scope để chống spam theo IP và tài khoản đăng nhập. */
    private void limit(String scope, HttpServletRequest request, User user, int ipLimit, int userLimit) {
        String userId = user == null ? null : user.getId();
        String ip = request == null ? null : request.getRemoteAddr();
        rateLimitService.checkAllowed(scope, ip, userId, ipLimit, userId == null ? 0 : userLimit);
        rateLimitService.recordAttempt(scope, ip, userId, ipLimit, userId == null ? 0 : userLimit);
    }
}
