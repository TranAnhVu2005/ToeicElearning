# Bản đồ đọc mã nguồn TOEIC Learning

> Toàn bộ mã nguồn Java/JS/JSX đã được bổ sung chú thích tiếng Việt trực tiếp bên trong từng file (bỏ liên kết mẫu cũ). Bản đồ dưới đây giúp lần theo chức năng từ màn hình đến API, nghiệp vụ và dữ liệu. Hành vi chi tiết vẫn cần đối chiếu với code và hợp đồng request/response.

## Cách lần theo chức năng

1. Bắt đầu tại route/page trong `frontend/src/App.jsx` hoặc endpoint trong controller backend.
2. Từ page lần tới frontend service; service gọi `apiClient.js` và URL tương ứng với controller.
3. Controller nhận request, xác định người gọi rồi chuyển xử lý sang service nghiệp vụ.
4. Service kiểm tra quy tắc/quyền, phối hợp repository và dịch vụ ngoài; repository đọc/ghi entity trong MySQL.
5. Request/DTO/mapper định nghĩa dữ liệu đầu vào, chuyển đổi và trả ra. Xem thêm `docs/03_API_SPEC.md`, `docs/04_FLOW_LOGIC.md`, `docs/06_SECURITY_SPEC.md`.

```mermaid
flowchart LR
  U[Người dùng] --> P[React Page / Component]
  P --> S[Frontend Service]
  S --> A[apiClient Axios]
  A --> C[Spring Controller]
  C --> B[Service nghiệp vụ]
  B --> R[Repository]
  R --> D[(MySQL Entity)]
  B --> X[Dịch vụ ngoài: PayOS, Cloudinary, Gemini, Gmail]
  C --> P
```

## Quy ước theo tầng

- `*Controller.java`: HTTP endpoint, request và response.
- `*Service.java`: hợp đồng; lớp triển khai chứa quy tắc và điều phối nghiệp vụ.
- `*Repository.java`: truy vấn/lưu dữ liệu; `entity/*`: ánh xạ CSDL.
- `request/*`, `dto/*`, `mapper/*`: dữ liệu đầu vào, đầu ra và chuyển đổi giữa các tầng.
- `frontend/src/pages/*`: màn hình; `components/*`: giao diện dùng lại; `services/*`: REST client; `context/*`: state dùng chung.

## Danh mục file

### Backend · common

- `common/constant/ActionMessage.java` — Tập trung thông điệp hành động dùng chung để API phản hồi nhất quán.
- `common/constant/StatusMessage.java` — Tập trung thông điệp trạng thái dùng chung trong response API.
- `common/construct/BaseRestfulController.java` — Lớp nền chia sẻ cấu trúc REST controller cơ bản cho controller kế thừa.
- `common/construct/BaseRestfulService.java` — Lớp nền chia sẻ thao tác REST service cơ bản cho service kế thừa.
- `common/dto/ApiResponse.java` — Khung response API thống nhất, chứa mã/trạng thái, thông điệp và dữ liệu trả về frontend.
- `common/dto/ApiViews.java` — Định nghĩa dữ liệu ApiViews được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `common/dto/BaseCreatedDTO.java` — Định nghĩa dữ liệu BaseCreatedDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `common/dto/BaseCreatedUpdatedDTO.java` — Định nghĩa dữ liệu BaseCreatedUpdatedDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `common/dto/BaseDTO.java` — Định nghĩa dữ liệu BaseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `common/dto/PageParams.java` — Chuẩn hóa tham số phân trang, sắp xếp và lọc nhận từ query string.
- `common/dto/PageResponse.java` — Đóng gói danh sách kết quả cùng thông tin phân trang cho frontend.
- `common/enums/ErrorCode.java` — Liệt kê mã lỗi ứng dụng; service dùng để báo lỗi và GlobalExceptionHandler ánh xạ thành HTTP response.
- `common/enums/ExamSessionStatus.java` — Liệt kê vòng đời phiên thi, dùng để kiểm soát tiếp tục, nộp hoặc hủy bài.
- `common/enums/RoleType.java` — Liệt kê vai trò tài khoản được hỗ trợ và dùng trong kiểm tra quyền.
- `common/enums/TeacherApplicationStatus.java` — Liệt kê trạng thái hồ sơ giáo viên trong các bước thanh toán và xét duyệt.
- `common/enums/TestCatalogCategory.java` — Liệt kê nhóm đề mà catalog/API hỗ trợ lọc.
- `common/enums/TestStatus.java` — Liệt kê trạng thái vòng đời đề, quyết định đề có được hiển thị hoặc làm bài không.
- `common/exception/AppException.java` — Exception nghiệp vụ mang ErrorCode để báo lỗi có ý nghĩa; GlobalExceptionHandler ánh xạ thành response API.
- `common/exception/GlobalExceptionHandler.java` — Chuyển exception từ controller/service thành HTTP status và ApiResponse thống nhất cho frontend.
- `common/service/AuditEventService.java` — Ghi thao tác cần kiểm toán vào AuditEventRepository; được gọi bởi các service xử lý nghiệp vụ nhạy cảm.
- `common/service/CloudinaryService.java` — Tích hợp Cloudinary để kiểm tra upload, tạo URL theo loại media và dọn asset khi nghiệp vụ yêu cầu.

### Backend · config

- `config/CloudinaryConfig.java` — Cấu hình Spring cho CloudinaryConfig; đăng ký bean hoặc quy tắc dùng chung.
- `config/JacksonConfig.java` — Cấu hình Spring cho JacksonConfig; đăng ký bean hoặc quy tắc dùng chung.
- `config/SecurityConfig.java` — Cấu hình Spring cho SecurityConfig; đăng ký bean hoặc quy tắc dùng chung.

### Backend · entity

- `entity/Assignment.java` — Mô hình dữ liệu Assignment ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/AssignmentSubmission.java` — Mô hình dữ liệu AssignmentSubmission ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/AuditEvent.java` — Mô hình dữ liệu AuditEvent ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/base/BaseCreatedEntity.java` — Mô hình dữ liệu BaseCreatedEntity ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/base/BaseCreatedUpdatedEntity.java` — Mô hình dữ liệu BaseCreatedUpdatedEntity ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/base/BaseEntity.java` — Mô hình dữ liệu BaseEntity ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/ClassMember.java` — Mô hình dữ liệu ClassMember ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/Classroom.java` — Mô hình dữ liệu Classroom ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/ContextQuestion.java` — Mô hình dữ liệu ContextQuestion ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/ExamMediaAsset.java` — Mô hình dữ liệu ExamMediaAsset ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/ExamSession.java` — Mô hình dữ liệu ExamSession ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/LoginAttemptBucket.java` — Mô hình dữ liệu LoginAttemptBucket ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/Material.java` — Mô hình dữ liệu Material ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/Notification.java` — Mô hình dữ liệu Notification ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/Part.java` — Mô hình dữ liệu Part ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/PaymentTransaction.java` — Mô hình dữ liệu PaymentTransaction ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/Question.java` — Mô hình dữ liệu Question ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/Role.java` — Mô hình dữ liệu Role ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/TeacherApplication.java` — Mô hình dữ liệu TeacherApplication ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/Test.java` — Mô hình dữ liệu Test ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/TestComment.java` — Mô hình dữ liệu TestComment ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/TestEntitlement.java` — Mô hình dữ liệu TestEntitlement ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/TestResult.java` — Mô hình dữ liệu TestResult ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/User.java` — Mô hình dữ liệu User ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/UserAnswer.java` — Mô hình dữ liệu UserAnswer ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.
- `entity/UserPresence.java` — Mô hình dữ liệu UserPresence ánh xạ thông tin nghiệp vụ xuống CSDL; luồng thường đi qua repository rồi service.

### Backend · module

- `module/admin/AdminController.java` — Điểm tiếp nhận API cho nhóm chức năng Admin; đọc request, gọi service và tạo response.
- `module/admin/dto/ActivityMetricsPointResponse.java` — Định nghĩa dữ liệu ActivityMetricsPointResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/admin/dto/AdminOverviewMetricsResponse.java` — Định nghĩa dữ liệu AdminOverviewMetricsResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/admin/dto/AdminResponseDTO.java` — Định nghĩa dữ liệu AdminResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/admin/dto/AuditEventResponse.java` — Định nghĩa dữ liệu AuditEventResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/admin/dto/DailyTestMetricsResponse.java` — Định nghĩa dữ liệu DailyTestMetricsResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/admin/dto/PaymentTransactionResponseDTO.java` — Định nghĩa dữ liệu PaymentTransactionResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/admin/mapper/AdminMapper.java` — Chuyển đổi dữ liệu giữa entity và DTO cho Admin; được service sử dụng.
- `module/admin/request/LockUserRequest.java` — Định nghĩa dữ liệu đầu vào LockUserRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/admin/service/AdminMetricsService.java` — Service (`@Service`) tổng hợp thống kê người dùng đang online (`user_presence`) và số lượt bắt đầu/nộp bài theo ngày/tháng.
- `module/admin/service/AdminService.java` — Interface dịch vụ quản trị người dùng; phần triển khai nằm trong `AdminServiceImpl`.
- `module/admin/service/AdminServiceImpl.java` — Lớp triển khai (`@Service`) nghiệp vụ quản trị tài khoản (danh sách phân trang, khóa/mở khóa và tăng `authVersion`).
- `module/admin/service/PaymentAdminService.java` — Service (`@Service`) tra cứu danh sách và chi tiết giao dịch PayOS cho Admin.
- `module/admin/TeacherApplicationAdminController.java` — Điểm tiếp nhận API cho nhóm chức năng TeacherApplicationAdmin; đọc request, gọi service và tạo response.
- `module/ai/AiAssistantController.java` — Điểm tiếp nhận API cho nhóm chức năng AiAssistant; đọc request, gọi service và tạo response.
- `module/ai/dto/AiChatResponseDTO.java` — Định nghĩa dữ liệu AiChatResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/ai/request/AiChatRequest.java` — Định nghĩa dữ liệu đầu vào AiChatRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/ai/service/AiAssistantService.java` — Khai báo hợp đồng nghiệp vụ AiAssistantService; phần triển khai nằm trong lớp tương ứng.
- `module/ai/service/AiAssistantServiceImpl.java` — Điều phối nghiệp vụ AiAssistantServiceImpl; thường được controller gọi và phối hợp repository hoặc dịch vụ ngoài.
- `module/auth/AuthController.java` — Điểm tiếp nhận API cho nhóm chức năng Auth; đọc request, gọi service và tạo response.
- `module/auth/dto/AuthResponseDTO.java` — Định nghĩa dữ liệu AuthResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/auth/mapper/AuthMapper.java` — Chuyển đổi dữ liệu giữa entity và DTO cho Auth; được service sử dụng.
- `module/auth/request/GoogleLoginRequest.java` — Định nghĩa dữ liệu đầu vào GoogleLoginRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/auth/request/LoginRequest.java` — Định nghĩa dữ liệu đầu vào LoginRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/auth/request/RegisterRequest.java` — Định nghĩa dữ liệu đầu vào RegisterRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/auth/service/AuthService.java` — Interface dịch vụ xác thực (đăng ký, đăng nhập, Google login); phần triển khai nằm trong `AuthServiceImpl`.
- `module/auth/service/AuthServiceImpl.java` — Lớp triển khai (`@Service`) nghiệp vụ đăng ký, đăng nhập và cấp JWT.
- `module/auth/service/GoogleIdTokenVerifier.java` — Thành phần xác minh chữ ký RS256 (JWK), `aud`, `iss`, hạn token và `email_verified` của Google ID token.
- `module/auth/service/LoginRateLimitService.java` — Service (`@Service`) chống brute-force và giới hạn tần suất theo bucket SHA-256 trong `auth_login_attempt`.
- `module/classroom/ClassRoomController.java` — Điểm tiếp nhận API cho nhóm chức năng ClassRoom; đọc request, gọi service và tạo response.
- `module/classroom/dto/AssignmentResponse.java` — Định nghĩa dữ liệu AssignmentResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/dto/AssignmentSubmissionResponse.java` — Định nghĩa dữ liệu AssignmentSubmissionResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/dto/AssignmentSummaryResponse.java` — Định nghĩa dữ liệu AssignmentSummaryResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/dto/ClassMemberResponse.java` — Định nghĩa dữ liệu ClassMemberResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/dto/ClassroomInvitationResponse.java` — Định nghĩa dữ liệu ClassroomInvitationResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/dto/ClassroomResponse.java` — Định nghĩa dữ liệu ClassroomResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/dto/ClassroomResponseDTO.java` — Định nghĩa dữ liệu ClassroomResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/dto/MaterialDownloadResponse.java` — Định nghĩa dữ liệu MaterialDownloadResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/dto/MaterialResponse.java` — Định nghĩa dữ liệu MaterialResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/classroom/LatePolicy.java` — Enum chính sách nộp trễ của bài tập (`REJECT_AFTER_DEADLINE`, `ACCEPT_AND_MARK_LATE`).
- `module/classroom/request/AssignmentFeedbackRequest.java` — Định nghĩa dữ liệu đầu vào AssignmentFeedbackRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/classroom/request/AssignmentRequest.java` — Định nghĩa dữ liệu đầu vào AssignmentRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/classroom/request/ChangeClassMemberStatusRequest.java` — Định nghĩa dữ liệu đầu vào ChangeClassMemberStatusRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/classroom/request/ClassroomAnnouncementRequest.java` — Định nghĩa dữ liệu đầu vào ClassroomAnnouncementRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/classroom/request/CreateClassroomRequest.java` — Định nghĩa dữ liệu đầu vào CreateClassroomRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/classroom/request/CustomizeClassroomRequest.java` — Định nghĩa dữ liệu đầu vào CustomizeClassroomRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/classroom/request/InviteStudentsRequest.java` — Định nghĩa dữ liệu đầu vào InviteStudentsRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/classroom/request/JoinClassroomRequest.java` — Định nghĩa dữ liệu đầu vào JoinClassroomRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/classroom/service/AssignmentService.java` — Service (`@Service`) quản lý giao/sửa/xóa bài tập TOEIC và PDF, nộp/chấm bài PDF, gắn `TestResult` và tổng hợp điểm lớp.
- `module/classroom/service/ClassroomEmailService.java` — Service (`@Service`) gửi email HTML qua Gmail SMTP khi mời học viên, giao bài tập hoặc đăng thông báo lớp.
- `module/classroom/service/ClassroomService.java` — Service (`@Service`) quản lý tạo/sửa lớp, màu chủ đề/ảnh bìa, xoay mã lớp, duyệt/chặn thành viên và mời hàng loạt qua Gmail.
- `module/classroom/service/MaterialService.java` — Service (`@Service`) quản lý tải lên PDF private ngoài lock DB (`TransactionTemplate`), kiểm tra quota, xem trước/tải link ký và xóa tài liệu kèm dọn Cloudinary.
- `module/exam/dto/CommentResponseDTO.java` — Định nghĩa dữ liệu CommentResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/dto/DictationContextResponseDTO.java` — Định nghĩa dữ liệu DictationContextResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/dto/DictationResponseDTO.java` — Định nghĩa dữ liệu DictationResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/dto/ExamSessionResponse.java` — Định nghĩa dữ liệu ExamSessionResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/dto/PartForUserResponseDTO.java` — Định nghĩa dữ liệu PartForUserResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/dto/SubmitExamResponseDTO.java` — Định nghĩa dữ liệu SubmitExamResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/dto/TestAccessResponse.java` — Định nghĩa dữ liệu TestAccessResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/dto/TestHistoryResponseDTO.java` — Định nghĩa dữ liệu TestHistoryResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/dto/TestResultDetailResponseDTO.java` — Định nghĩa dữ liệu TestResultDetailResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/exam/ExamController.java` — Điểm tiếp nhận API cho nhóm chức năng Exam; đọc request, gọi service và tạo response.
- `module/exam/mapper/PartForUserMapper.java` — Chuyển đổi dữ liệu giữa entity và DTO cho PartForUser; được service sử dụng.
- `module/exam/request/ContextQuestionRequest.java` — Định nghĩa dữ liệu đầu vào ContextQuestionRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/request/CreateCommentRequest.java` — Định nghĩa dữ liệu đầu vào CreateCommentRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/request/CreateTestRequest.java` — Định nghĩa dữ liệu đầu vào CreateTestRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/request/QuestionRequest.java` — Định nghĩa dữ liệu đầu vào QuestionRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/request/SaveExamSessionAnswersRequest.java` — Định nghĩa dữ liệu đầu vào SaveExamSessionAnswersRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/request/StartExamSessionRequest.java` — Định nghĩa dữ liệu đầu vào StartExamSessionRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/request/SubmitExamAnswer.java` — Định nghĩa dữ liệu đầu vào SubmitExamAnswer và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/request/TestMetadataRequest.java` — Định nghĩa dữ liệu đầu vào TestMetadataRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/request/TestPartRequest.java` — Định nghĩa dữ liệu đầu vào TestPartRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/exam/service/ExamService.java` — Interface dịch vụ đề thi, phiên làm bài, chấm điểm, xem lại, dictation và bình luận; phần triển khai nằm trong `ExamServiceImpl`.
- `module/exam/service/ExamServiceImpl.java` — Lớp triển khai (`@Service`) nghiệp vụ lõi của phân hệ đề thi và phòng thi.
- `module/exam/service/ExamSessionCleanupService.java` — Service (`@Service` + `@Scheduled`) định kỳ mỗi 5 phút đánh dấu `EXPIRED` và xóa nháp các phiên thi quá hạn.
- `module/media/MediaController.java` — Điểm tiếp nhận API cho nhóm chức năng Media (`POST /api/media/upload` và `GET /api/media/local/**`); đọc request, gọi service và tạo response.
- `module/media/service/ExamMediaAssetService.java` — Service (`@Service`) đăng ký và xác minh quyền sở hữu các tệp media private của đề thi (`exam_media_asset`).
- `module/notification/dto/NotificationResponse.java` — Định nghĩa dữ liệu NotificationResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/notification/NotificationController.java` — Điểm tiếp nhận API cho nhóm chức năng Notification; đọc request, gọi service và tạo response.
- `module/notification/service/NotificationService.java` — Service (`@Service`) tạo, truy vấn phân trang, đếm chưa đọc, đánh dấu đã đọc và xóa thông báo cá nhân.
- `module/payment/dto/CheckoutResponse.java` — Định nghĩa dữ liệu CheckoutResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/payment/dto/PaymentStatusResponse.java` — Định nghĩa dữ liệu PaymentStatusResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/payment/dto/VipCheckoutRequest.java` — Định nghĩa dữ liệu VipCheckoutRequest được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/payment/PaymentController.java` — Điểm tiếp nhận API cho nhóm chức năng Payment; đọc request, gọi service và tạo response.
- `module/payment/service/PayosGatewayService.java` — Service (`@Service`) gọi PayOS API (`/v2/payment-requests`) và xác minh chữ ký webhook HMAC-SHA256.
- `module/payment/service/PayosPaymentService.java` — Service (`@Service`) quản lý vòng đời `PaymentTransaction`, xử lý webhook idempotent, đồng bộ đơn chờ và cấp quyền/cập nhật hồ sơ giáo viên.
- `module/payment/service/VipPurchaseService.java` — Service (`@Service`) khởi tạo phiên thanh toán PayOS cho đề VIP theo giá lưu trong DB.
- `module/teacher/dto/TeacherApplicationResponse.java` — Định nghĩa dữ liệu TeacherApplicationResponse được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/teacher/request/TeacherApplicationRequest.java` — Định nghĩa dữ liệu đầu vào TeacherApplicationRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/teacher/request/TeacherApplicationReviewRequest.java` — Định nghĩa dữ liệu đầu vào TeacherApplicationReviewRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/teacher/service/TeacherApplicationService.java` — Service (`@Service`) tiếp nhận hồ sơ đăng ký giáo viên, tái tạo mã QR PayOS nếu hết hạn và xử lý duyệt/từ chối nâng `ROLE_TEACHER`.
- `module/teacher/TeacherApplicationController.java` — Điểm tiếp nhận API cho nhóm chức năng TeacherApplication; đọc request, gọi service và tạo response.
- `module/user/dto/UserResponseDTO.java` — Định nghĩa dữ liệu UserResponseDTO được chuyển giữa các tầng hoặc trả về client; không chứa nghiệp vụ chính.
- `module/user/mapper/UserMapper.java` — Chuyển đổi dữ liệu giữa entity và DTO cho User; được service sử dụng.
- `module/user/request/SetLocalPasswordRequest.java` — Định nghĩa dữ liệu đầu vào SetLocalPasswordRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/user/request/UserChangePasswordRequest.java` — Định nghĩa dữ liệu đầu vào UserChangePasswordRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/user/request/UserUpdateProfileRequest.java` — Định nghĩa dữ liệu đầu vào UserUpdateProfileRequest và các ràng buộc kiểm tra trước khi xử lý.
- `module/user/service/UserPresenceService.java` — Service (`@Service`) ghi nhận heartbeat trực tuyến của người dùng vào `user_presence` (tối đa 1 lần/phút/user).
- `module/user/service/UserService.java` — Interface dịch vụ hồ sơ, đổi mật khẩu và đặt mật khẩu cục bộ cho tài khoản Google; phần triển khai nằm trong `UserServiceImpl`.
- `module/user/service/UserServiceImpl.java` — Lớp triển khai (`@Service`) nghiệp vụ hồ sơ và bảo mật tài khoản người dùng.
- `module/user/UserController.java` — Điểm tiếp nhận API cho nhóm chức năng User; đọc request, gọi service và tạo response.

### Backend · repository

- `repository/AssignmentRepository.java` — Truy vấn và lưu trữ dữ liệu của Assignment; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/AssignmentSubmissionRepository.java` — Truy vấn và lưu trữ dữ liệu của AssignmentSubmission; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/AuditEventRepository.java` — Truy vấn và lưu trữ dữ liệu của AuditEvent; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/base/BaseRepository.java` — Truy vấn và lưu trữ dữ liệu của Base; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/ClassMemberRepository.java` — Truy vấn và lưu trữ dữ liệu của ClassMember; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/ClassroomRepository.java` — Truy vấn và lưu trữ dữ liệu của Classroom; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/ContextQuestionRepository.java` — Truy vấn và lưu trữ dữ liệu của ContextQuestion; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/ExamMediaAssetRepository.java` — Truy vấn và lưu trữ dữ liệu của ExamMediaAsset; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/ExamSessionRepository.java` — Truy vấn và lưu trữ dữ liệu của ExamSession; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/MaterialRepository.java` — Truy vấn và lưu trữ dữ liệu của Material; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/NotificationRepository.java` — Truy vấn và lưu trữ dữ liệu của Notification; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/PartRepository.java` — Truy vấn và lưu trữ dữ liệu của Part; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/PaymentTransactionRepository.java` — Truy vấn và lưu trữ dữ liệu của PaymentTransaction; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/QuestionRepository.java` — Truy vấn và lưu trữ dữ liệu của Question; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/RoleRepository.java` — Truy vấn và lưu trữ dữ liệu của Role; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/TeacherApplicationRepository.java` — Truy vấn và lưu trữ dữ liệu của TeacherApplication; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/TestCommentRepository.java` — Truy vấn và lưu trữ dữ liệu của TestComment; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/TestEntitlementRepository.java` — Truy vấn và lưu trữ dữ liệu của TestEntitlement; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/TestRepository.java` — Truy vấn và lưu trữ dữ liệu của Test; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/TestResultRepository.java` — Truy vấn và lưu trữ dữ liệu của TestResult; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/UserAnswerRepository.java` — Truy vấn và lưu trữ dữ liệu của UserAnswer; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/UserNotificationRepository.java` — Truy vấn và lưu trữ dữ liệu của UserNotification; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/UserPresenceRepository.java` — Truy vấn và lưu trữ dữ liệu của UserPresence; quy tắc nghiệp vụ nằm ở service tương ứng.
- `repository/UserRepository.java` — Truy vấn và lưu trữ dữ liệu của User; quy tắc nghiệp vụ nằm ở service tương ứng.

### Backend · security

- `security/JwtAccessDeniedHandler.java` — Thành phần xác thực/phân quyền JwtAccessDeniedHandler được Spring Security dùng để bảo vệ API.
- `security/JwtAuthenticationEntryPoint.java` — Thành phần xác thực/phân quyền JwtAuthenticationEntryPoint được Spring Security dùng để bảo vệ API.
- `security/JwtAuthenticationFilter.java` — Thành phần xác thực/phân quyền JwtAuthenticationFilter được Spring Security dùng để bảo vệ API.
- `security/JwtService.java` — Thành phần xác thực/phân quyền JwtService được Spring Security dùng để bảo vệ API.

### Backend · ServletInitializer.java

- `ServletInitializer.java` — Cấu hình `SpringBootServletInitializer` khi đóng gói và triển khai file WAR lên Servlet container ngoài.

### Backend · ToeicLearningApplication.java

- `ToeicLearningApplication.java` — Điểm khởi chạy chính (`@SpringBootApplication`, `@EnableScheduling`) của ứng dụng backend.

### Frontend · api

- `api/apiClient.js` — Cấu hình Axios dùng chung cho các frontend service.

### Frontend · App.jsx

- `App.jsx` — Khai báo khung ứng dụng và cấu hình route, nối URL với page và lớp bảo vệ route.

### Frontend · components

- `components/common/AdminNavTabs.jsx` — Thành phần dùng chung AdminNavTabs để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/AdminPageHeader.jsx` — Thành phần dùng chung AdminPageHeader để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/AiAssistantWidget.jsx` — Thành phần dùng chung AiAssistantWidget để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/ErrorBoundary.jsx` — Thành phần dùng chung ErrorBoundary để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/FloralGarland.jsx` — Thành phần dùng chung FloralGarland để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/Modal.jsx` — Thành phần dùng chung Modal để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/Pagination.jsx` — Thành phần dùng chung Pagination để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/Toast.jsx` — Thành phần dùng chung Toast để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/TobyMascot.jsx` — Thành phần dùng chung TobyMascot để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/common/UserAvatar.jsx` — Thành phần dùng chung UserAvatar để thống nhất response, lỗi, kiểu dữ liệu hoặc tích hợp hạ tầng.
- `components/home/FeaturedCoursesSection.jsx` — Component giao diện dùng lại FeaturedCoursesSection, được page hoặc layout ghép vào.
- `components/home/HeroSection.jsx` — Component giao diện dùng lại HeroSection, được page hoặc layout ghép vào.
- `components/home/HomeLearningSection.jsx` — Component giao diện dùng lại HomeLearningSection, được page hoặc layout ghép vào.
- `components/home/HomeStudyOverviewSection.jsx` — Component giao diện dùng lại HomeStudyOverviewSection, được page hoặc layout ghép vào.
- `components/home/StatsCounter.jsx` — File giữ chỗ (trống, hiện không còn dùng trên `HomePage.jsx` sau khi gỡ khối ticker thống kê).
- `components/layout/Footer.jsx` — Component giao diện dùng lại Footer, được page hoặc layout ghép vào.
- `components/layout/Navbar.jsx` — Component giao diện dùng lại Navbar, được page hoặc layout ghép vào.
- `components/layout/ProtectedRoute.jsx` — Component bảo vệ route theo đăng nhập và vai trò ở giao diện (quyền thật vẫn do Backend kiểm tra).

### Frontend · constants

- `constants/etsDirections.js` — Hằng số hướng dẫn làm bài chuẩn ETS cho từng Part (Listening/Reading).

### Frontend · context

- `context/AuthContext.jsx` — State dùng chung AuthContext cung cấp dữ liệu và hành động cho React component.

### Frontend · main.jsx

- `main.jsx` — Điểm khởi chạy React, tạo root và gắn ứng dụng vào trang HTML.

### Frontend · pages

- `pages/admin/AdminDashboardPage.jsx` — Màn hình quản trị AdminDashboardPage; phối hợp frontend service để thao tác dữ liệu cho Admin.
- `pages/admin/PaymentManagementPage.jsx` — Màn hình quản trị PaymentManagementPage; phối hợp frontend service để thao tác dữ liệu cho Admin.
- `pages/admin/TeacherApplicationsPage.jsx` — Màn hình quản trị TeacherApplicationsPage; phối hợp frontend service để thao tác dữ liệu cho Admin.
- `pages/admin/TestManagementPage.jsx` — Màn hình quản trị TestManagementPage; phối hợp frontend service để thao tác dữ liệu cho Admin.
- `pages/admin/UserManagementPage.jsx` — Màn hình quản trị UserManagementPage; phối hợp frontend service để thao tác dữ liệu cho Admin.
- `pages/ClassroomsPage.jsx` — Màn hình/route ClassroomsPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/ContactPage.jsx` — Màn hình/route ContactPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/CourseDetailPage.jsx` — Màn hình/route CourseDetailPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/CoursesPage.jsx` — Màn hình/route CoursesPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/DictationTakePage.jsx` — Màn hình/route DictationTakePage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/ExamTakePage.jsx` — Màn hình/route ExamTakePage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/HomePage.jsx` — Màn hình/route HomePage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/LoginPage.jsx` — Màn hình/route LoginPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/NotFoundPage.jsx` — Màn hình/route NotFoundPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/NotificationsPage.jsx` — Màn hình/route NotificationsPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/PaymentResultPage.jsx` — Màn hình/route PaymentResultPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/PracticePage.jsx` — Màn hình chọn luyện tập cũ (giữ lại tương thích trong repo; route `/practice` hiện chuyển hướng về `/courses` và chọn Part tại `CourseDetailPage.jsx`).
- `pages/ProfilePage.jsx` — Màn hình/route ProfilePage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/RegisterPage.jsx` — Màn hình/route RegisterPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/TeacherApplicationPage.jsx` — Màn hình/route TeacherApplicationPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.
- `pages/TestResultPage.jsx` — Màn hình/route TestResultPage; phối hợp component, context và frontend service để thực hiện luồng người dùng.

### Frontend · services

- `services/adminService.js` — REST client phía trình duyệt cho admin; nối page với API backend qua apiClient.
- `services/aiService.js` — REST client phía trình duyệt cho ai; nối page với API backend qua apiClient.
- `services/authService.js` — REST client phía trình duyệt cho auth; nối page với API backend qua apiClient.
- `services/classroomService.js` — REST client phía trình duyệt cho classroom; nối page với API backend qua apiClient.
- `services/examService.js` — REST client phía trình duyệt cho exam; nối page với API backend qua apiClient.
- `services/notificationService.js` — REST client phía trình duyệt cho notification; nối page với API backend qua apiClient.
- `services/teacherApplicationService.js` — REST client phía trình duyệt cho teacherApplication; nối page với API backend qua apiClient.
- `services/uploadService.js` — REST client phía trình duyệt cho upload; nối page với API backend qua apiClient.
- `services/userService.js` — REST client phía trình duyệt cho user; nối page với API backend qua apiClient.
- `services/vipPurchaseService.js` — REST client phía trình duyệt cho vipPurchase; nối page với API backend qua apiClient.

### Frontend · utils

- `utils/aiVoiceHelpers.js` — Các hàm tiện ích aiVoiceHelpers được dùng lại trong giao diện.

## Luồng tiêu biểu để trình bày

- **Đăng nhập:** `LoginPage.jsx` → `authService.js` → `AuthController` → `AuthServiceImpl` → `UserRepository`; `JwtService` tạo/kiểm tra JWT, `JwtAuthenticationFilter` xác thực request, `AuthContext.jsx` giữ trạng thái phiên giao diện.
- **Làm và nộp bài:** `CourseDetailPage.jsx`/`ExamTakePage.jsx` → `examService.js` → `ExamController` → `ExamServiceImpl`; `ExamSession` lưu tiến trình, `TestResult`/`UserAnswer` lưu kết quả xem lại.
- **Mua đề VIP:** page mua đề → `vipPurchaseService.js` → `PaymentController`/`PayosGatewayService` → `PayosPaymentService`; webhook được xác minh server-side trước khi cấp `TestEntitlement`.
- **Lớp học và PDF:** `ClassroomsPage.jsx` → `classroomService.js` → `ClassRoomController` → `ClassroomService`/`MaterialService`/`AssignmentService`; dữ liệu lưu trong entity/repository, file qua `CloudinaryService`, email qua `ClassroomEmailService`.
- **Trợ lý Nuna:** `AiAssistantWidget.jsx` → `aiService.js` → `AiAssistantController` → `AiAssistantServiceImpl`; helper ghi âm trình duyệt nằm trong `aiVoiceHelpers.js`.
- **Quản trị:** page trong `frontend/src/pages/admin/` → `adminService.js` hoặc service tương ứng → controller/service module admin; người dùng, giao dịch, metrics và duyệt giáo viên là các luồng riêng.

## Gợi ý trình bày

Kể theo thứ tự: người dùng thao tác ở đâu → request nào được gửi → backend kiểm tra quyền/nghiệp vụ gì → dữ liệu nào được lưu → response cập nhật giao diện ra sao. Backend quyết định quyền lớp, quyền đề VIP, trạng thái thanh toán và quyền sở hữu kết quả. Điểm Full Test được gắn nhãn ước tính, không giới thiệu là điểm ETS chính thức. Trạng thái triển khai xem `PROJECT_CONTEXT.md` và `docs/07_IMPLEMENTATION_STATUS.md`.
