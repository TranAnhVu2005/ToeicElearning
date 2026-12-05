# Cẩm nang Đọc hiểu và Bảo vệ Dự án — TOEIC Learning

> Tài liệu này tổng hợp **chính xác 100% theo mã nguồn và cơ sở dữ liệu hiện tại** để bạn nắm trọn kiến trúc, các luồng xử lý từ Frontend → Backend → MySQL → dịch vụ ngoài, và tự tin trả lời câu hỏi vấn đáp của giảng viên.

---

## 1. Tổng quan dự án và Công nghệ thực tế

**TOEIC Learning** là hệ thống web luyện thi TOEIC trực tuyến kết hợp **Phòng thi chuẩn 7 Part**, **Luyện nghe chép chính tả (Dictation)**, **Lớp học trực tuyến kiểu Google Classroom**, **Thương mại đề VIP / đăng ký Giáo viên qua PayOS** và **Trợ lý AI Nuna**.

### Kiến trúc tổng thể
Hệ thống gồm 2 ứng dụng chạy độc lập, giao tiếp qua **REST API (JSON + JWT Bearer)**:

```text
[Trình duyệt / React 19 + Vite 8 SPA]
        │  Axios (apiClient.js tự gắn Authorization: Bearer <JWT>)
        ▼
[Backend Spring Boot 4.1.0 — Modular Monolith (Cổng 8080)]
  ├── Spring Security + JwtAuthenticationFilter (xác thực, RBAC, kiểm tra khóa tài khoản)
  ├── Controller (nhận HTTP request, validate DTO, kiểm tra @PreAuthorize)
  ├── Service / ServiceImpl (xử lý nghiệp vụ, kiểm tra quyền sở hữu đối tượng)
  ├── Repository (Spring Data JPA / Hibernate 7.4)
  └── Tích hợp dịch vụ ngoài:
        ├── Cloudinary (lưu ảnh, audio, PDF private)
        ├── PayOS (tạo mã QR thanh toán + nhận Webhook HMAC-SHA256)
        ├── Google OAuth / OIDC (đăng nhập bằng Google)
        ├── Gemini 2.5 Flash API (Trợ lý AI Nuna hỏi đáp & giọng nói)
        └── Gmail SMTP (mời học viên hàng loạt, thông báo bài tập & bảng tin)
        │
        ▼
[MySQL — Cơ sở dữ liệu `toeiclearning` gồm 23 bảng]
```

> **Lưu ý khi trình bày kiến trúc:** Backend được thiết kế theo mô hình **Modular Monolith** (một ứng dụng Spring Boot duy nhất nhưng tách rõ 10 module nghiệp vụ: `auth`, `exam`, `user`, `admin`, `classroom`, `payment`, `teacher`, `media`, `notification`, `ai`), không dùng microservices để phù hợp quy mô đồ án và dễ bảo trì, mở rộng.

### Công nghệ & Phiên bản chính xác trong mã nguồn
- **Backend (`backend/pom.xml`)**: Java 17, Spring Boot **4.1.0**, Spring Security, Spring Data JPA (Hibernate 7.4), MySQL (`mysql-connector-j`), JWT (`jjwt 0.11.5`), Cloudinary SDK (`cloudinary-http44 1.36.0`), Maven (đóng gói WAR).
- **Frontend (`frontend/package.json`)**: React **19.2.8**, Vite **8.2.2**, React Router **7.18.3**, Tailwind CSS **4.3.3**, Axios **1.20.0**, `@react-oauth/google`, `lucide-react`, `oxlint`.
- **3 vai trò người dùng (`role`)**:
  - **`ROLE_USER` (Học viên)**: Luyện Part, làm Full Test 200 câu, nghe chép chính tả Dictation, xem lại bài và hỏi Trợ lý AI Nuna, bình luận đề, tham gia lớp học, nộp bài tập (đề thi hoặc PDF), mua đề VIP, nộp hồ sơ đăng ký Giáo viên.
  - **`ROLE_TEACHER` (Giáo viên)**: Ngoài quyền học tập cơ bản, tạo và quản lý lớp học, tuỳ chỉnh màu chủ đề/ảnh bìa lớp, mời học viên hàng loạt qua Gmail, đăng thông báo bảng tin (in-app + Gmail), tải tài liệu PDF private, tạo đề riêng của lớp, giao bài tập (Đề thi TOEIC hoặc Tệp PDF), xem trước/chấm điểm và nhận xét bài nộp, xóa bài tập/tài liệu (tự dọn Cloudinary).
  - **`ROLE_ADMIN` (Quản trị viên)**: Dashboard thống kê người dùng trực tuyến và lượt thi, thêm/sửa/xuất bản/xóa đề thi hệ thống (trình soạn thảo toàn màn hình), khóa/mở khóa tài khoản, tra cứu giao dịch PayOS, duyệt hoặc từ chối hồ sơ đăng ký Giáo viên, xem nhật ký bảo mật (`audit_event`).

---

## 2. Cấu trúc thư mục cần nhớ

### Backend (`backend/src/main/java/com/ctu_cit_nienLuanNganh/toeicLearning/`)
- `ToeicLearningApplication.java`: Điểm khởi chạy Spring Boot.
- `module/<tên_module>/`: Gồm `Controller`, `service/`, `dto/`, `request/`, `mapper/` của 10 phân hệ (`auth`, `exam`, `user`, `admin`, `classroom`, `payment`, `teacher`, `media`, `notification`, `ai`).
- `entity/`: 23 lớp Entity ánh xạ 1-1 với 23 bảng MySQL.
- `repository/`: 23 Repository Spring Data JPA (các truy vấn khóa dòng dùng native SQL `SELECT ... FOR UPDATE` để tương thích MySQL/MariaDB trên Hibernate 7.4).
- `security/`: `JwtService`, `JwtAuthenticationFilter` (giải mã JWT, đối chiếu `authVersion` và trạng thái khóa tài khoản).
- `config/`: `SecurityConfig` (phân quyền deny-by-default, CORS), `CloudinaryConfig` (kèm DNS resolver dự phòng), `JacksonConfig`.
- `common/`: `ApiResponse<T>` (chuẩn hóa JSON trả về `{ code, message, data }`), `ErrorCode`, `AppException`, `GlobalExceptionHandler`, `CloudinaryService`, `AuditEventService`.
- `backend/src/main/resources/application.properties`: Nạp biến môi trường (tự đọc thêm `backend/.env` khi chạy local qua `spring.config.import=optional:file:.env[.properties],optional:file:backend/.env[.properties]`). Bản deploy dùng `application-prod.properties`.
- `database/toeic_elearning.sql`: File SQL thống nhất duy nhất của dự án gồm đầy đủ 23 bảng + 3 vai trò + 7 Part + 20 bộ đề thi `PUBLISHED` (`ETS TOEIC 2026 - TEST 01..10`, `YBM TOEIC 2026 - TEST 01..10`), không chèn sẵn user và không chứa `DROP DATABASE` (chạy thẳng được trên cả Cloud MySQL lẫn MySQL local).

### Frontend (`frontend/src/`)
- `App.jsx`: Khai báo toàn bộ route bằng `React.lazy`, bọc trong `AuthProvider`, `ErrorBoundary`, `Navbar`, `AiAssistantWidget` và `Footer`.
- `components/layout/ProtectedRoute.jsx`: Chặn điều hướng theo đăng nhập/vai trò ở UI (chỉ hỗ trợ UX, quyền thật do Backend quyết định).
- `context/AuthContext.jsx`: Lưu `currentUser`, `accessToken`, đồng bộ hồ sơ khi F5 qua `GET /api/user/me`.
- `api/apiClient.js`: Cấu hình Axios (`VITE_API_BASE_URL`, mặc định `http://localhost:8080/api`), tự động gắn header `Authorization: Bearer <token>`, xử lý FormData và tự đăng xuất khi gặp `401` hoặc mã lỗi tài khoản bị khóa (`403` code `2009`).
- `services/`: Tách riêng file gọi API cho từng phân hệ (`authService.js`, `examService.js`, `classroomService.js`, `vipPurchaseService.js`, `teacherApplicationService.js`, `aiService.js`, `adminService.js`, `notificationService.js`, `userService.js`, `uploadService.js`).
- `pages/`: Các màn hình tương ứng từng route (bao gồm `pages/admin/` cho 5 trang Quản trị).

---

## 3. Các luồng hoạt động cốt lõi (Đầu cuối)

### Luồng 1: Đăng nhập, JWT và Khóa tài khoản tức thì

```text
LoginPage.jsx → AuthContext.login() → authService.login()
 → POST /api/auth/login (AuthController)
 → LoginRateLimitService (chống brute-force, lưu hash bucket vào bảng auth_login_attempt)
 → AuthServiceImpl.login()
   ├── Tìm User theo email hoặc số điện thoại
   ├── Kiểm tra mật khẩu bằng BCrypt (PasswordEncoder)
   ├── Kiểm tra user.isLocked == false
   └── JwtService tạo JWT (chỉ nhúng sub = userId và authVersion, KHÔNG nhúng role vào JWT)
 → Trả AuthResponseDTO + accessToken → Frontend lưu localStorage & React state
```

**Với mọi request về sau:**
1. `apiClient.js` tự gắn `Authorization: Bearer <token>`.
2. `JwtAuthenticationFilter` xác minh chữ ký JWT, đọc `userId` (`sub`) và `authVersion` trong token, rồi tra cứu `User` (cùng `Role` và `isLocked`) trực tiếp từ MySQL trên mỗi request (nhờ vậy đổi quyền/khóa tài khoản có hiệu lực ngay mà không phụ thuộc claim tĩnh trong token):
   - Nếu `user.isLocked == true` → chặn ngay với **`403 USER_ACCOUNT_LOCKED` (mã 2009)**, Frontend tự xóa phiên và đẩy về `/login` (kiểm tra trước `authVersion` để trả đúng thông báo bị khóa ngay cả khi việc khóa tài khoản đã làm tăng `authVersion`).
   - Nếu `token.authVersion != user.authVersion` → từ chối ngay (`401`).
   - Khi Admin khóa tài khoản, người dùng đổi mật khẩu, hoặc tài khoản Google đặt mật khẩu cục bộ (`POST /api/user/setpassword`), Backend tăng `user.authVersion = authVersion + 1` → **toàn bộ token cũ lập tức vô hiệu dù chưa hết hạn**.

**Đăng nhập bằng Google:**
- Frontend dùng `@react-oauth/google` lấy `idToken` gửi `POST /api/auth/google`.
- Backend xác minh chữ ký RS256 của Google bằng public key (JWK), kiểm tra `aud` khớp `GOOGLE_CLIENT_ID`, lấy `sub` (`google_sub`) và email để tìm hoặc tạo tài khoản `ROLE_USER`, rồi cấp JWT nội bộ của hệ thống.

---

### Luồng 2: Cấu trúc đề thi TOEIC, Phòng thi tự lưu phiên và Chấm điểm

#### Cấu trúc dữ liệu 3 tầng của đề thi TOEIC
```text
Test (1 bộ đề: 200 câu)
  └── ContextQuestion (1 cụm câu hỏi: chứa đoạn văn, ảnh, audio, transcript, bản dịch, gắn 1 Part)
        └── Question (từng câu hỏi cụ thể: questionNumber 1..200, A/B/C/D, correctAnswer, explanation)
```
- **Tại sao phải có bảng `context_question` ở giữa?**
  Vì trong TOEIC chuẩn ETS, Part 3 (hội thoại 3 câu), Part 4 (bài nói 3 câu), Part 6 (đoạn văn 4 chỗ trống) và Part 7 (bài đọc đơn/đôi/ba gồm 2–5 câu) có **nhiều câu hỏi dùng chung 1 audio, 1 hình ảnh hoặc 1 cụm đoạn văn**. Tách `context_question` giúp tránh trùng lặp dữ liệu, lưu chung `transcript` và `translation` cho cả cụm.
  - `ContextQuestion.orderIndex`: số thứ tự câu đầu tiên của cụm.
  - `Question.questionNumber`: số thứ tự câu trên toàn bài (1–200).
  - Part 2 chỉ có 3 phương án `A/B/C`; Part 6 cho phép để trống `questionContent` (điền khuyết).

#### Luồng làm bài thi & Tự động lưu phiên (`Resumable Exam Session`)
```text
1. Chọn đề ở /courses → mở /courses/:testId (CourseDetailPage)
   ├── Tab Luyện tập từng phần: chọn 1..7 Part, tự nhập thời gian (1–300 phút hoặc 0/trống = không giới hạn)
   ├── Tab Làm Full Test: 200 câu / 120 phút
   ├── Tab Chép chính tả (Dictation): /courses/:testId/dictation
   └── Tab Thảo luận & Lịch sử làm đề

2. Bắt đầu thi (/courses/:testId/take — ExamTakePage)
   → POST /api/exam/sessions (ExamController → ExamServiceImpl)
   ├── Kiểm tra quyền truy cập đề (đề thường / đề VIP đã có TestEntitlement / đề riêng lớp có ClassMember APPROVED)
   ├── Khóa hàng user bằng native SELECT ... FOR UPDATE (tránh tạo 2 phiên song song)
   ├── Nếu đã có phiên ACTIVE trùng đề & chế độ (khi F5/reload): KHÔI PHỤC lại phiên đó + thời gian còn lại + đáp án đã chọn
   └── Nếu chưa có: tạo ExamSession mới, chỉ trả câu hỏi & phương án (KHÔNG trả correctAnswer và explanation)

3. Trong lúc làm bài (Autosave 2 lớp)
   → Chọn đáp án / cắm cờ (Flag) → lưu ngay vào sessionStorage
   → Gửi hàng đợi gom nhóm PATCH /api/exam/sessions/{sessionId}/answers lên MySQL (exam_session.answers_json)
   → Nếu F5 / đóng nhầm tab / rớt mạng: mở lại đề sẽ khôi phục nguyên vẹn.
   → Chỉ khi người dùng chủ động bấm "Thoát phòng thi" và xác nhận rời bài thì mới gọi DELETE /api/exam/sessions/{sessionId} để hủy phiên.

4. Nộp bài và Chấm điểm phía Server
   → POST /api/exam/submit (kèm sessionId và submissionKey UUID)
   ├── Kiểm tra idempotency theo (user_id, submission_key): nếu mạng lag gửi lặp 2 lần, chỉ chấm & lưu đúng 1 bản ghi TestResult
   ├── Chấm điểm 100% ở Server bằng đáp án gốc trong bảng question (không bao giờ tin điểm từ client)
   ├── Nếu là Full Test đủ 200 câu: tra cứu bảng quy đổi LISTENING_SCORE_TABLE (0–100 → 5–495) và READING_SCORE_TABLE (0–100 → 5–495), cộng thành điểm ước tính 10–990 (ESTIMATED_SCALED)
   ├── Nếu là Luyện từng Part (< 200 câu): lưu số câu đúng thực tế (RAW_CORRECT_COUNT)
   ├── Lưu TestResult + danh sách UserAnswer, đánh dấu ExamSession = SUBMITTED
   ├── Cập nhật tiến độ User: currentStreak, highestStreak, lastActiveDate, totalScore (điểm Full Test cao nhất)
   └── Trả resultId → chuyển sang /results/{resultId} (TestResultPage) để xem lời giải, transcript, bản dịch và bấm "Luyện lại câu sai".
```

---

### Luồng 3: Luyện nghe chép chính tả (`Dictation`)
- Frontend gọi riêng `GET /api/exam/{testId}/dictation` (kiểm tra quyền VIP/lớp học ở server).
- Endpoint này chỉ trả danh sách `ContextQuestion` thuộc **Listening (Part 1–4)** kèm `audioUrl`, `transcript`, `translation` — **tuyệt đối không lộ `correctAnswer`** của câu hỏi trắc nghiệm.
- Tại `DictationTakePage.jsx`, câu thoại được tách theo dấu câu (`.`, `,`, `;`, `:`, `?`, `!`), che phần sau bằng `*****`, cho phép gõ và bấm `Enter` (`Ctrl + Enter`) để đối chiếu từng từ, có nút **Bỏ qua vế**, **Hiển thị từ gợi ý đến dấu câu** và chỉnh tốc độ phát `0.5×–2.0×`.

---

### Luồng 4: Lớp học trực tuyến (`/classrooms`) — Tài liệu PDF, Bài tập Đề thi & Bài tập PDF

Lớp học có 4 tab: **Bảng tin (`Stream`)**, **Bài tập trên lớp (`Classwork`)**, **Mọi người (`People`)** và **Điểm số (`Grades`)**. Mọi API trong `ClassRoomController` đều kiểm tra quyền sở hữu lớp (`teacher_id`) hoặc tư cách thành viên đã duyệt (`class_member.status = APPROVED`) ở phía server.

#### 1. Quản lý lớp, Tuỳ chỉnh giao diện và Mời qua Gmail
- Giáo viên tạo lớp (sinh mã `class_code` ngẫu nhiên, có thể xoay mã mới làm vô hiệu mã cũ), tuỳ chỉnh màu chủ đề & ảnh bìa (`PATCH /api/classrooms/{id}/appearance` → lưu `classroom.theme_color`, `classroom.banner_url`).
- **Mời học viên hàng loạt qua Gmail (`POST /api/classrooms/{id}/invitations`)**:
  - Nếu Gmail đã có tài khoản học viên (`ROLE_USER`) → hệ thống **tự động thêm và duyệt thẳng (`APPROVED`)** vào lớp + tạo thông báo in-app + gửi email xác nhận.
  - Nếu chưa có tài khoản → gửi email HTML qua `ClassroomEmailService` chứa mã lớp và link tham gia nhanh (`/classrooms?joinCode=...`).
- Khi giáo viên đăng thông báo bảng tin (`POST /api/classrooms/{id}/announcements`), giao bài tập mới hoặc đổi hạn nộp, hệ thống gửi đồng thời **thông báo in-app** và **email Gmail** tới học viên đã duyệt.

#### 2. Tài liệu PDF Private & Tách biệt với PDF đính kèm bài tập
- Tài liệu lớp được tải lên Cloudinary ở chế độ **private raw** (`resource_type = "raw"`, `type = "private"`), kiểm tra magic-byte PDF (`%PDF-` ... `%%EOF`), giới hạn `≤ 10 MiB/tệp`, tổng hạn mức `512 MiB/lớp`.
- **Tách biệt Tài liệu lớp và PDF bài tập (`material.assignment_attachment`)**:
  - Tải từ mục **Tài liệu lớp học**: `assignmentAttachment = false`, `notify = true` → hiển thị ở mục Tài liệu lớp, lên Bảng tin và gửi thông báo.
  - Tải kèm trong form **Giao bài tập dạng PDF**: `assignmentAttachment = true`, `notify = false` → chỉ gắn vào `assignment.material_id`, **không lặp lại ở mục Tài liệu lớp và không phát trùng thông báo**.
- **Xem trước & Tải PDF bảo mật**:
  - Xem trước trực tiếp: `GET /api/classrooms/{classroomId}/materials/{materialId}/preview` — backend kiểm tra quyền thành viên, tạo link ký Cloudinary, tự tải byte PDF (có kiểm tra host `api.cloudinary.com` / `res.cloudinary.com`) và stream trực tiếp về trình duyệt.
  - Tải về máy: `GET .../download` — trả link ký Cloudinary có thời hạn **5 phút**.
- **Không khóa DB khi upload mạng**: `MaterialService.upload` và `AssignmentService.submitPdfAssignment` dùng `TransactionTemplate` để đẩy tệp lên Cloudinary **bên ngoài transaction DB**, chỉ mở transaction khóa dòng vài mili-giây lúc lưu bản ghi vào MySQL (tránh lỗi `Lock wait timeout exceeded`).

#### 3. Giao bài tập (Đề thi TOEIC hoặc Tệp PDF), Nộp bài, Chấm điểm & Dọn lưu trữ Cloudinary
- **Bài tập Đề thi TOEIC (`assignment.test_id != null`)**: Học viên làm bài tại `/courses/:testId/take?assignmentId=...`; khi nộp bài, `ExamServiceImpl` gọi `AssignmentService.attachSubmission(...)` (khóa `FOR UPDATE` trên `assignment` và `class_member`), kiểm tra `deadline` và `latePolicy` (`REJECT_AFTER_DEADLINE` từ chối nộp trễ, hoặc `ACCEPT_AND_MARK_LATE` cho phép và đánh dấu `assignment_late = true`), gắn `test_result.assignment_id`. Giáo viên xem thống kê và gửi nhận xét (`PATCH /api/classrooms/assignments/submissions/{resultId}/feedback`).
- **Bài tập dạng file PDF (`assignment.material_id != null`, `test_id = null`)**:
  - Học viên xem/tải đề PDF, rồi nộp bài làm PDF kèm ghi chú qua `POST /api/classrooms/assignments/{assignmentId}/pdf-submissions` → lưu bảng `assignment_submission` (tôn trọng `deadline` & `latePolicy`).
  - Khi học viên **Nộp lại bài PDF**, bản nộp cũ tự động bị xóa khỏi DB và xóa tệp PDF cũ trên Cloudinary.
  - Cả giáo viên chủ lớp và học viên chủ bài nộp đều xem trước (`GET .../pdf-submissions/{id}/preview`) hoặc tải bài nộp (`GET .../download`).
  - Giáo viên chấm điểm (`0–990`, tuỳ chọn) và gửi nhận xét (`PATCH .../pdf-submissions/{id}/feedback`) ngay trên tab **Điểm số**, tự động gửi thông báo về cho học viên.
- **Xóa bài tập / Xóa tài liệu kèm dọn Cloudinary**:
  - Xóa tài liệu (`DELETE /{classroomId}/materials/{materialId}`): chặn nếu đang gắn với bài tập đang mở; nếu hợp lệ thì xóa bản ghi DB và xóa tệp PDF trên Cloudinary.
  - Xóa bài tập (`DELETE /assignments/{assignmentId}`): gỡ `assignment_id = NULL` trên `test_result` và `exam_session` (bảo toàn lịch sử thi của học viên), xóa toàn bộ `assignment_submission`, xóa `assignment` và `material` đính kèm riêng (`assignment_attachment = true`), đồng thời **xóa sạch toàn bộ tệp PDF liên quan trên Cloudinary**.

---

### Luồng 5: Thanh toán PayOS (Mua Đề VIP & Đăng ký Giáo viên)

```text
1. Khởi tạo thanh toán
   - Mua đề VIP: POST /api/payments/vip/checkout (gửi `{ testId }`, xử lý tại VipPurchaseService)
   - Đăng ký Giáo viên: POST /api/teacher-applications (TeacherApplicationService, phí mặc định 2.000 ₫)
   → Server tự đọc giá từ DB/config (không tin số tiền client gửi)
   → Lưu PaymentTransaction (status = PENDING, sinh payos_order_code unique)
   → Gọi PayOS API tạo checkoutUrl + mã QR VietQR → trả về Frontend

2. Xác nhận thanh toán (Backend-verified — KHÔNG tin URL redirect!)
   ├── Nhánh chính: PayOS gọi Webhook POST /api/payments/payos/webhook
   │    → PayosGatewayService xác minh chữ ký HMAC-SHA256 bằng PAYOS_CHECKSUM_KEY
   │    → Khóa dòng PaymentTransaction bằng SELECT ... FOR UPDATE (chống xử lý trùng khi webhook gửi lặp)
   │    → Đối chiếu orderCode, số tiền, trạng thái → cập nhật SUCCESS + paid_at
   │    → Nếu là TEST_VIP: cấp quyền vĩnh viễn vào bảng test_entitlement
   │    → Nếu là TEACHER_APPLICATION: chuyển hồ sơ từ PENDING_PAYMENT → PENDING_REVIEW (chờ Admin duyệt)
   └── Nhánh đồng bộ dự phòng: Khi Frontend về /payment/result và hỏi trạng thái,
       PayosPaymentService.syncPendingPaymentIfPossible() chủ động gọi PayOS API kiểm tra đơn PENDING.

3. Phê duyệt Giáo viên (tách biệt với thanh toán)
   → Admin vào /admin/teacher-applications → duyệt (APPROVED) mới đổi user.role thành ROLE_TEACHER
   → Hoặc từ chối (REJECTED) kèm lý do. Nếu mã QR PayOS cũ hết hạn, người dùng có thể tạo lại mã QR mới ngay trên hồ sơ PENDING_PAYMENT hiện có.
```

---

### Luồng 6: Trợ lý AI Nuna (`module/ai` + `AiAssistantWidget.jsx`)
- **Chống gian lận thi cử**: Widget tự động ẩn và dừng mọi tác vụ micro/loa khi URL khớp `/courses/:testId/take`.
- **Hỏi đáp thông minh có ngữ cảnh (`POST /api/ai/chat`)**:
  - Tự nhận diện trang hiện tại (`pageContext`).
  - Khi học viên ở trang kết quả `/results/:resultId`, backend xác minh **quyền sở hữu `TestResult`** trước khi đọc câu hỏi, đoạn văn, lời thoại `transcript`, bản dịch, đáp án đúng, đáp án học viên chọn và lời giải từ MySQL để bơm vào ngữ cảnh gửi **Gemini 2.5 Flash**.
  - Nếu mất kết nối Gemini hoặc chưa cấu hình API key, hệ thống tự rơi về **Smart Local Tutor** trên backend để vẫn giải thích câu hỏi và hướng dẫn sử dụng website đầy đủ.
- **Giọng nói tối giản (`1 nút Micro duy nhất`) & Đọc phản hồi**:
  - Mặc định ưu tiên **Web Speech API** ngay trên trình duyệt (chuyển giọng nói thành chữ theo thời gian thực, chọn nhanh `Tiếng Việt` / `Tiếng Anh`).
  - Nếu trình duyệt không hỗ trợ Web Speech API hoặc gặp lỗi mạng, tự động chuyển ngầm sang **ghi âm WAV gửi AI (`POST /api/ai/voice-chat`)** (chỉ cho tài khoản đã đăng nhập, kiểm tra magic-byte WAV trong RAM, tối đa 4 MiB / 45 giây, không lưu đĩa).
  - Nút **Đọc / Dừng** phát giọng đọc tự nhiên qua `POST /api/ai/tts` (dự phòng `window.speechSynthesis`).

---

### Luồng 7: Quản trị hệ thống (`/admin/**`)
- **Quản trị Đề thi (`/admin/tests`)**: Trình soạn đề toàn màn hình (không dùng modal nhỏ), hỗ trợ lưu tạm `localStorage` (`2.5s` debounce), nút **Lưu bản nháp (`Ctrl+S`)** trả về `testId` ngay để tránh tạo trùng, **mẫu đề nhanh** (Full Test 200 câu, Listening 100, Reading 100, Mini Test 50), sửa đề tại chỗ (`upsertTestDetailInPlace`) giữ nguyên khóa ngoại `user_answers` lịch sử, cập nhật nhanh metadata (`PATCH /api/exam/update/{id}/metadata`), và xóa an toàn (nếu đề đã có kết quả/giao dịch/bài tập thì chuyển về `DRAFT`, chưa có mới xóa cứng).
- **Quản lý Giao dịch PayOS (`/admin/payments`)**: Thanh lọc 2 tầng (ô tìm kiếm kéo ngang theo tên/email/mã GD; hàng dưới lọc trạng thái, loại sản phẩm, từ ngày, đến ngày kèm nút **Tìm kiếm** và **Đặt lại**).
- **Dashboard (`/admin/dashboard`)**: Theo dõi người dùng đang online (`user_presence`, heartbeat 5 phút), biểu đồ lượt bắt đầu/nộp bài theo ngày, và nhật ký bảo mật (`audit_event`).

---

## 4. Bản đồ 23 bảng Cơ sở dữ liệu (Gom theo 5 cụm dễ nhớ)

| Cụm nghiệp vụ | Số bảng | Danh sách bảng & Vai trò cốt lõi |
|---|---:|---|
| **1. Tài khoản, Phân quyền & Bảo mật** | 5 | `role` (ADMIN/USER/TEACHER), `user` (thông tin, `auth_version`, `is_locked`, `google_sub`, `current_streak`, `highest_streak`, `total_score`), `auth_login_attempt` (chống brute-force), `user_presence` (online realtime), `audit_event` (nhật ký bảo mật). |
| **2. Đề thi TOEIC & Làm bài** | 8 | `part` (Part 1–7), `test` (đề thường/VIP/đề riêng lớp), `context_question` (đoạn văn/ảnh/audio/transcript/translation), `question` (câu 1–200, A/B/C/D, đáp án, giải thích), `exam_media_asset` (quản lý media private của đề), `exam_session` (phiên thi đang làm dở + `answers_json`), `test_result` (kết quả + điểm quy đổi + `submission_key`), `user_answer` (chi tiết từng câu đã chọn). |
| **3. Lớp học & Bài tập** | 5 | `classroom` (tên, mã lớp, `theme_color`, `banner_url`), `class_member` (thành viên `PENDING`/`APPROVED`/`BLOCKED`/`REMOVED`), `material` (tài liệu PDF private + cờ `assignment_attachment`), `assignment` (bài tập gắn `test_id` hoặc `material_id`, `deadline`, `late_policy`), `assignment_submission` (bài nộp PDF của học viên + điểm + nhận xét giáo viên). |
| **4. Thương mại PayOS & Giáo viên** | 3 | `payment_transaction` (đơn PayOS, `payos_order_code`, số tiền, trạng thái), `test_entitlement` (quyền sở hữu vĩnh viễn đề VIP), `teacher_application` (hồ sơ đăng ký giáo viên & trạng thái duyệt). |
| **5. Thông báo & Thảo luận** | 2 | `notification` (thông báo 6 danh mục), `test_comment` (bình luận & trả lời theo đề thi). |

*(Tổng cộng: `5 + 8 + 5 + 3 + 2 = 23` bảng, khớp 100% với `database/toeic_elearning.sql`, `CDM.mdj` và 23 bảng trong báo cáo Word).*

---

## 5. Bộ câu hỏi vấn đáp thường gặp của Giảng viên và Cách trả lời

### Câu 1: Vì sao chọn kiến trúc Modular Monolith thay vì Microservices?
- **Trả lời:** Vì quy mô hệ thống là đồ án cá nhân/nhóm nhỏ với 1 cơ sở dữ liệu MySQL tập trung. Modular Monolith giúp tách code sạch sẽ thành 10 module nghiệp vụ độc lập (`auth`, `exam`, `classroom`, `payment`, `ai`...) để dễ đọc, dễ bảo trì, giao dịch ACID giữa các bảng (như thanh toán → cấp quyền VIP) đơn giản và ít lỗi mạng hơn microservices; sau này nếu cần vẫn dễ tách từng module thành service riêng.

### Câu 2: JWT là stateless, vậy khi Admin khóa tài khoản hoặc người dùng đổi mật khẩu thì làm sao vô hiệu hóa token cũ ngay lập tức?
- **Trả lời:** Trong bảng `user` có cột `auth_version` (kiểu `INT`) và `is_locked` (`BOOLEAN`). Khi tạo JWT, server nhúng `authVersion` vào claim của token. Ở mỗi request, `JwtAuthenticationFilter` đọc user từ DB và so sánh `token.authVersion` với `user.auth_version`, đồng thời kiểm tra `is_locked`. Khi Admin khóa tài khoản hoặc user đổi mật khẩu, server tăng `auth_version` lên `+1` nên mọi JWT phát hành trước đó bị từ chối ngay lập tức (trả `403` mã `2009` nếu bị khóa hoặc `401`).

### Câu 3: Vì sao thiết kế 3 bảng `test` → `context_question` → `question` mà không gộp vào 1 bảng?
- **Trả lời:** Theo cấu trúc TOEIC chuẩn, Part 3, 4, 6, 7 có nhiều câu hỏi (3–5 câu) dùng chung 1 file audio, 1 đoạn hội thoại hoặc 1 cụm bài đọc kèm `transcript` và `translation`. Bảng `context_question` đóng vai trò lưu ngữ cảnh dùng chung đó để tránh lặp lại dữ liệu dư thừa, đảm bảo chuẩn hóa 3NF và hỗ trợ hiển thị theo từng cụm câu giống đề thi thật.

### Câu 4: Học viên đang làm bài thi 120 phút mà lỡ bấm F5 hoặc mất mạng thì dữ liệu có mất không? Nếu mạng lag bấm Nộp bài 2 lần thì sao?
- **Trả lời:**
  - **Chống mất bài khi F5/mất mạng:** Hệ thống dùng cơ chế `Resumable Exam Session` (bảng `exam_session`). Đáp án được lưu 2 lớp: tức thì ở `sessionStorage` của trình duyệt và đồng bộ liên tục lên MySQL qua `PATCH /api/exam/sessions/{id}/answers`. Khi tải lại trang, `POST /api/exam/sessions` tự động khôi phục đúng phiên `ACTIVE` cùng đáp án và thời gian còn lại.
  - **Chống nộp trùng 2 lần:** Frontend sinh một `submissionKey` (UUID) gắn với lần nộp đó; bảng `test_result` có ràng buộc `UNIQUE (user_id, submission_key)`. Nếu request nộp bài bị gửi lặp, backend nhận diện trùng khóa và trả lại đúng kết quả đã chấm thay vì lưu 2 bản ghi.

### Câu 5: Hệ thống chấm điểm TOEIC như thế nào? Có phải điểm ETS chính thức không?
- **Trả lời:** Mọi việc chấm điểm đều thực hiện 100% ở Backend bằng đáp án trong bảng `question` (không tin điểm từ client).
  - Với **Full Test đủ 200 câu**, backend đếm số câu đúng riêng của Listening (100 câu) và Reading (100 câu), tra cứu 2 bảng quy đổi (`LISTENING_SCORE_TABLE` và `READING_SCORE_TABLE`) sang thang `5–495` mỗi kỹ năng, tổng `10–990` và gắn nhãn rõ là **điểm ước tính luyện tập (`ESTIMATED_SCALED`)**, không tuyên bố là điểm ETS chính thức.
  - Với **Luyện tập từng Part (< 200 câu)**, hệ thống trả số câu đúng thực tế (`RAW_CORRECT_COUNT`) chứ không nhân tỷ lệ giả sang thang 990.

### Câu 6: Làm sao đảm bảo học viên không gian lận đáp án qua DevTools Network hay Trợ lý AI khi đang làm bài thi?
- **Trả lời:**
  1. API lấy đề làm bài và API `Dictation` chỉ trả câu hỏi, phương án, audio/đoạn văn; **không trả `correctAnswer` và `explanation`** trước khi nộp bài.
  2. Trên phòng thi (`/courses/:testId/take`), widget Trợ lý AI Nuna tự động ẩn và tắt micro/loa.
  3. Tại trang xem lại kết quả (`/results/:resultId`), khi Nuna đọc câu hỏi để giải thích, backend bắt buộc xác minh quyền sở hữu `TestResult` thuộc về chính user đang đăng nhập.

### Câu 7: Nếu người dùng tự sửa URL trên trình duyệt thành `/payment/result?status=PAID` thì có mở khóa được đề VIP không?
- **Trả lời:** **Không.** Trang `/payment/result` chỉ là trang hiển thị sau redirect. Quyền sở hữu đề VIP (`test_entitlement`) và trạng thái giao dịch `SUCCESS` chỉ được Backend cập nhật sau khi **xác minh chữ ký HMAC-SHA256 từ Webhook PayOS** (`POST /api/payments/payos/webhook`) hoặc khi Backend tự gọi thẳng PayOS API để đối chiếu đơn hàng (`syncPendingPaymentIfPossible`), kết hợp khóa dòng `SELECT ... FOR UPDATE` để xử lý idempotent khi Webhook gửi lặp.

### Câu 8: Tài liệu PDF lớp học và bài nộp PDF của học viên được bảo vệ và quản lý dung lượng như thế nào?
- **Trả lời:**
  - Tất cả PDF lớp học và bài nộp học viên được kiểm tra magic-byte PDF (`%PDF-...%%EOF`), giới hạn `≤ 10 MiB/tệp`, lưu ở chế độ **private raw** trên Cloudinary (`resource_type=raw, type=private`).
  - Người ngoài lớp không mở được link trực tiếp; khi xem trước (`/preview`) hoặc tải về (`/download`), server kiểm tra quyền thành viên `APPROVED` hoặc giáo viên chủ lớp rồi mới tạo link ký tạm hạn 5 phút hoặc stream dữ liệu về trình duyệt.
  - Để tránh đầy dung lượng Cloudinary: khi học viên nộp lại bài PDF mới, tệp cũ tự bị xóa; khi giáo viên xóa tài liệu hoặc xóa bài tập, backend xóa bản ghi DB và tự động gọi Cloudinary xóa luôn toàn bộ tệp PDF liên quan.
  - Ngoài ra, bước upload mạng lên Cloudinary được tách ra ngoài transaction DB bằng `TransactionTemplate` để không giữ khóa `FOR UPDATE` trong lúc mạng chậm, tránh lỗi MySQL `Lock wait timeout exceeded`.

### Câu 9: Tại sao có cột `material.assignment_attachment` và `assignment.material_id`?
- **Trả lời:** Để hỗ trợ giáo viên giao bài tập dạng **file PDF** mà không bắt buộc phải chọn đề thi TOEIC (`assignment.material_id` trỏ tới `material.id`, `test_id` cho phép `NULL`). Cờ `material.assignment_attachment = true` giúp phân biệt tệp PDF tải kèm riêng cho bài tập với tài liệu học tập chung của lớp (`assignment_attachment = false`), tránh bị hiển thị trùng lặp ở mục Tài liệu lớp và tránh gửi trùng 2 thông báo trên Bảng tin.

### Câu 10: Các biện pháp bảo mật nổi bật của dự án là gì?
- **Trả lời:**
  - Nguyên tắc **Deny-by-default** trong `SecurityConfig`, kết hợp `@PreAuthorize` theo role và kiểm tra quyền sở hữu đối tượng ở tầng Service.
  - Mật khẩu mã hóa **BCrypt**; JWT có `authVersion` thu hồi token tức thì; rate-limit đăng nhập/upload lưu hash bucket trong `auth_login_attempt`.
  - Bí mật (JWT secret, Cloudinary API key/secret, PayOS checksum key, Gemini key, Gmail app password) được tách ra biến môi trường / `.env` (nằm trong `.gitignore`, không hardcode trong source).
  - Upload media kiểm tra magic-byte thật của file (ảnh JPEG/PNG, audio MP3/WAV/M4A, PDF); media VIP/lớp học dùng private delivery; route local media chặn mọi asset đã đăng ký `authenticated`.
  - Ghi nhận nhật ký các sự kiện quan trọng (đăng nhập, khóa tài khoản, giao dịch, nộp bài, xóa tài liệu...) vào bảng `audit_event`.

---

## 6. Cách chạy nhanh dự án khi demo bảo vệ

1. **Khởi động MySQL** (chạy file duy nhất `database/toeic_elearning.sql` lên DB trống để khởi tạo đủ 23 bảng và 20 đề thi; sau khi đăng ký tài khoản đầu tiên trên web thì chạy lệnh `UPDATE user` ở cuối file SQL để nâng lên `ROLE_ADMIN`).
2. **Kiểm tra file `backend/.env`** đã có đầy đủ `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CLOUDINARY_*`, `PAYOS_*`, `GEMINI_API_KEY`, `MAIL_USERNAME`, `MAIL_PASSWORD`.
3. **Chạy Backend** (trong thư mục `backend/`):
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```
   *(Mở cổng `http://localhost:8080`, Spring Boot tự nạp `backend/.env` nhờ `spring.config.import`).*
4. **Chạy Frontend** (trong thư mục `frontend/`):
   ```powershell
   npm install
   npm run dev
   ```
   *(Mở trình duyệt tại `http://localhost:5173`).*
5. *(Tùy chọn khi demo thanh toán PayOS thật)*: Mở Cloudflare Tunnel trỏ tới `http://localhost:8080` và gắn đường dẫn `https://<domain-tunnel>/api/payments/payos/webhook` vào cấu hình Webhook trên PayOS Dashboard.
