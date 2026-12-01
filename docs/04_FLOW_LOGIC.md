# 04. Luồng nghiệp vụ và quy tắc TOEIC

> Đặc tả hành vi mục tiêu; xem `PROJECT_CONTEXT.md` để biết phần nào đã triển khai và đã được kiểm chứng.

> Các luồng mới cần ghép vào module và controller/service/page/service hiện có theo cấu trúc repository. Không cần thiết kế lại toàn hệ thống để thêm một luồng nghiệp vụ.

### Đổi mật khẩu và thu hồi JWT

1. Người dùng đã xác thực gửi mật khẩu hiện tại và mật khẩu mới; backend xác minh mật khẩu hiện tại, cập nhật hash và tăng `User.authVersion` trong cùng giao dịch.
2. JWT mang `authVersion` lúc phát hành. Filter đối chiếu claim với user được tải từ DB mỗi request; token cũ bị từ chối ngay khi version đổi.
3. UI xóa phiên hiện tại và yêu cầu đăng nhập lại bằng mật khẩu mới sau khi API đổi mật khẩu thành công.
4. Khóa hoặc mở khóa tài khoản cũng tăng version khi trạng thái thực sự đổi; khóa chặn tài khoản trong lúc khóa, và mở khóa không làm sống lại token cũ.

## 1. Catalog và quyền VIP

1. Tải catalog theo từ khóa, trang, trạng thái publish, nhóm cấu trúc đề (`ALL`, `FULL`, `LISTENING`, `READING`) và metadata free/VIP. Filter nhóm Part chạy phía server trước phân trang; `FULL` chỉ gồm đề có đúng 200 câu, Listening/Reading gồm đề có ít nhất một context thuộc Part tương ứng.
2. Backend chỉ trả nội dung đề mà user được quyền xem; draft chỉ dành cho staff có quyền.
3. Đề VIP chưa có entitlement chỉ hiển thị thông tin và giá VND do admin cấu hình, cùng CTA mua; không tải câu hỏi/media bị khóa. Đề đã gỡ khỏi catalog vẫn mở với người đã mua (entitlement vĩnh viễn), nhưng không lộ cho người khác.
4. Mỗi đề có giá riêng. Checkout nhận test ID, backend xác minh đề đang bán, đọc giá từ DB, snapshot amount/test vào payment; không dùng giá từ client. Nếu đã có quyền thì không thu tiền lần nữa.
5. Chỉ cấp entitlement sau IPN hợp lệ; retry/callback phải idempotent. Thay đổi giá sau này chỉ áp dụng checkout mới, không sửa giao dịch/biên nhận lịch sử.
6. Quyền mua là vĩnh viễn, không có `expiresAt`; refund/revoke không tự phát sinh cho tới khi có chính sách được duyệt.

**Trạng thái code:** admin form/entity có giá riêng; `/api/exam/{id}/access` trả metadata + access flag; checkout `/api/payments/vip/checkout` qua PayOS, webhook `/api/payments/payos/webhook` (và `/api/payments/webhook`) cấp `TestEntitlement`, notification, payment history `TEST_VIP`, và kiểm tra entitlement ở detail/part/submit đã nối. Đề có giao dịch không hard-delete.

### Gỡ hoặc xóa đề hệ thống (Admin)

1. Admin xác nhận thao tác gỡ đề khỏi catalog; UI giải thích đề có lịch sử sẽ được lưu dưới dạng nháp.
2. Backend kiểm tra có kết quả, giao dịch hoặc assignment tham chiếu đề hay không. Nếu có, đổi trạng thái sang `DRAFT`, giữ câu hỏi, media và tham chiếu assignment để lịch sử/quyền hiện có không bị mất, phản hồi `ARCHIVED`.
3. Nếu chưa có kết quả/giao dịch/assignment, backend xóa cứng đề. Trước đó, media đề private/public chỉ bị xóa khỏi Cloudinary khi không còn được context của đề khác tham chiếu; registry private được dọn cùng asset.
4. UI hiển thị kết quả thực tế từ backend, không khẳng định xóa vĩnh viễn cho trường hợp archive.

### Cập nhật đề hệ thống và đề đã có lịch sử

- Khi Admin cập nhật đề thi qua `PUT /api/exam/update/{id}`, backend thực hiện cập nhật tại chỗ (`upsertTestDetailInPlace`) các `ContextQuestion` và `Question` theo thứ tự câu hỏi thay vì xóa và tạo lại bản ghi mới. Nhờ đó các khóa ngoại `question_id` trong `user_answer` của các lượt thi lịch sử luôn được giữ nguyên vẹn và học viên vẫn xem lại bài làm cũ bình thường.
- Nếu chỉ thay đổi thông tin chung (tên đề, ảnh bìa, trạng thái `PUBLISHED`/`DRAFT`, cấu hình `isVip` và `vipPriceVnd`), UI có thể dùng `PATCH /api/exam/update/{id}/metadata` mà không cần gửi lại 200 câu hỏi; khi chuyển sang `PUBLISHED`, backend vẫn kiểm tra quyền media và tính hợp lệ của nội dung đề.
- Câu hỏi điền chỗ trống trong đoạn văn của Part 6 (câu 131–146) được phép để trống `questionContent` khi xuất bản theo đúng cấu trúc đề TOEIC thực tế.

## 1.1. Đăng ký giáo viên, thanh toán PayOS và duyệt

1. Người dùng gửi hồ sơ đăng ký giáo viên; hồ sơ bắt đầu ở `PENDING_PAYMENT`.
2. Backend tạo yêu cầu thanh toán PayOS (`/v2/payment-requests`) bằng mức phí lấy từ cấu hình (`TEACHER_APPLICATION_FEE_VND`, mặc định `2000` VND) và mã đơn `payosOrderCode` duy nhất.
3. Chỉ webhook PayOS hợp lệ (hoặc đối chiếu trạng thái `PAID` trực tiếp từ PayOS API qua `syncPendingPaymentIfPossible`) mới đánh dấu thanh toán thành công. Kết quả redirect của trình duyệt không phải bằng chứng thanh toán.
4. Sau thành công, gửi thông báo “Đã nhận thanh toán, hồ sơ đang chờ quản trị viên duyệt” (đồng thời thông báo cho toàn bộ Admin); trạng thái application chuyển sang `PENDING_REVIEW`.
5. Admin duyệt hoặc từ chối kèm lý do. Chỉ khi approve mới cấp role TEACHER; lưu admin, thời gian và quyết định.
6. Nếu liên kết thanh toán PayOS trước đó đã hết hạn (`EXPIRED`/`CANCELLED`/`PENDING` quá hạn) mà hồ sơ vẫn đang ở `PENDING_PAYMENT`, người dùng có thể bấm gửi lại trên trang `/teacher/application`: backend đồng bộ trạng thái đơn cũ với PayOS trước, nếu chưa thanh toán thì tái sử dụng dòng `PaymentTransaction` hiện có với `payosOrderCode` mới và trả về mã QR PayOS mới.

**Trạng thái code hiện tại:** các route hồ sơ giáo viên, webhook PayOS (`/api/payments/payos/webhook` và `/api/payments/webhook`), return (`/api/payments/payos/return`) và status (`/api/payments/me/{transactionReference}`) đã hoàn thiện. Phí lấy từ `TEACHER_APPLICATION_FEE_VND` (mặc định `2000` VND).

## 2. Auth và tài khoản khóa

- AuthContext khôi phục session rồi đồng bộ profile với `/api/user/me`.
- User bị khóa không được gọi nghiệp vụ cần xác thực; token cũ không bỏ qua được backend check.
- Khi người dùng đăng nhập bằng tài khoản đang bị khóa (`isLocked == true`) qua đăng nhập thông thường (`POST /api/auth/login`) hoặc Google OAuth (`POST /api/auth/google`), hệ thống phản hồi lỗi `403 USER_ACCOUNT_LOCKED` (code `2009`: *"Tài khoản của bạn đã bị khóa, vui lòng liên hệ quản trị viên"*), thông báo cụ thể cho người dùng biết trạng thái tài khoản thay vì gây hiểu lầm là sai mật khẩu; cả hai luồng đều ghi nhận audit thất bại (`login` tăng rate-limit thất bại theo IP + định danh, còn `loginWithGoogle` đếm `recordAttempt` theo IP ngay đầu request).
- Kiểm tra quyền ở từng API; UI guard chỉ phục vụ điều hướng.

## 3. Full test

1. Chỉ bắt đầu khi user có quyền; tải đủ Part/câu theo `questionNumber` tăng dần.
2. Thời lượng hiện tại 120 phút; hết giờ tự nộp theo hành vi UI. Thay đổi cần đồng bộ server/client.
3. Lưu lựa chọn theo question ID, cho phép bỏ trống; trạng thái điều hướng phải phản ánh state hiện tại.
4. Gửi `submissionKey` UUID ổn định cho lượt hiện tại, đáp án + thời gian; backend xác minh câu và tự chấm. Retry cùng key trả về result hiện có; bắt đầu lượt mới dùng key mới.
5. Hiện summary và lưu kết quả server để xem lại trên thiết bị khác.
6. Có thể chọn “Luyện câu sai” để tạo practice set từ các câu sai/bỏ trống ở lần thi. Lần luyện lại là attempt mới, không sửa kết quả gốc.
7. Với bài tập lớp, submit gắn đúng assignment và member; áp dụng deadline/late policy theo mục 8.

> Trạng thái hiện tại: UI gửi bài lên backend; server chấm từ answer key, lưu `TestResult`/`UserAnswer`, và history/review đọc dữ liệu server theo quyền sở hữu. ExamSession cũng tự lưu/khôi phục lựa chọn theo phạm vi và thời hạn nêu tại mục 12; cần xác minh migration/runtime MySQL trước khi coi luồng này sẵn sàng production.

- Khi xuất bản đề, backend kiểm tra nội dung bắt buộc theo Part và tính liên tục/duy nhất của `questionNumber` trong đúng dải global của Part (1–6, 7–31, 32–70, 71–100, 101–130, 131–146, 147–200). Với Part 7 (`147–200`), `validatePart7Grouping` kiểm tra mỗi cụm có `1–5` câu và kiểm tra các đoạn văn ghép tách bằng delimiter `--- BÀI ĐỌC 2 ---` / `--- BÀI ĐỌC 3 ---` không được rỗng; các quy chuẩn số cụm 10 đơn/2 đôi/3 ba được gợi ý từ UI builder. Có thể publish bộ luyện một phần, miễn câu hỏi nằm đúng dải Part và không trùng lặp; áp dụng cả create/update PUBLISHED và publish trực tiếp. Bản nháp vẫn được lưu khi còn thiếu nội dung.

## 4. Luyện theo Part

- Tải câu thuộc Part đã chọn; giữ global question number đúng.
- Part 1/2 có cách hiển thị chuyên biệt như tài liệu `05_UI_UX_SPEC.md`.
- Thời gian, xem giải thích ngay hay sau submit chưa được chủ dự án chốt; giữ hành vi hiện có cho đến khi có quyết định.

## 5. Quy tắc theo Part

- Part 1: mỗi câu có ảnh/audio; hướng dẫn chung “Chọn hình phù hợp nhất”; không lặp prompt hay text option. Bốn nút A/B/C/D.
- Part 2: một audio/câu chứa câu hỏi và response; chỉ hiện A/B/C, không render text option kể cả dữ liệu legacy có giá trị.
- Part 3: 13 contexts × 3 câu = 39; audio bắt buộc, ảnh tùy chọn; câu hỏi và bốn option có text.
- Part 4: 30 câu / 3 câu mỗi audio = 10 audio contexts. Audio bắt buộc, ảnh tùy chọn; câu hỏi và options có text. Đây cũng là cấu trúc ETS công bố; chỉ đổi nếu chủ dự án chủ ý muốn bộ đề phi chuẩn.
- Part 5: câu 101–130; Part 6: 131–146. Giữ cấu trúc hiện hành đến khi có mô tả riêng.
- Part 7: mỗi passage hiển thị một lần; câu hỏi gắn đúng passage. Nhóm passage đôi/ba theo bảng trong `02_DATABASE.md`.

## 6. Submit, history và review

- Server chấm từ answer key DB, không tin score client.
- Mỗi lần làm mới (không phải replay idempotent) lưu `TestResult`/`UserAnswer` và cập nhật tiến độ học tập trên dòng `User` đã khóa: tính `currentStreak` (tăng 1 nếu `lastActiveDate` là hôm qua, giữ nguyên nếu cùng ngày, đặt lại 1 nếu cách ngày), cập nhật `highestStreak`, `lastActiveDate` và `totalScore` (lưu điểm ước tính cao nhất của các lượt Full Test 200 câu).
- Mỗi lần làm lưu user, test, optional part, thời lượng, tổng câu, số đúng/điểm và timestamp.
- User chỉ xem history/review của mình; quyền admin cần policy riêng.
- Review (`/results/:resultId`) cho thấy lựa chọn đã chọn, đáp án đúng, đúng/sai, explanation và transcript/translation nếu phù hợp; bố cục 2 cột với bảng số câu bên phải hỗ trợ hover viền xanh `#1D4ED8` và khi bấm vào một ô số câu sẽ cuộn mượt tới câu đó kèm hiệu ứng viền/nền nổi bật trong 1.8 giây tương tự phòng thi.
- Quy tắc tính điểm TOEIC trong `ExamServiceImpl.java`:
  - **Full Test (đủ 200 câu)**: Quy đổi độc lập số câu đúng Listening (`0–100`) và Reading (`0–100`) qua 2 bảng tra cứu `LISTENING_SCORE_TABLE` (`0 -> 5`, `1..75 -> c * 5 + 10`, `76..95 -> c * 5 + 15`, `96..100 -> 495`) và `READING_SCORE_TABLE` (`0..2 -> 5`, `3..100 -> (c - 1) * 5`), cộng lại thành tổng điểm ước tính `10–990` (`scoreType = ESTIMATED_SCALED`).
  - **Luyện từng Part / < 200 câu**: Hiển thị trực tiếp số câu trả lời đúng (`scoreType = RAW_CORRECT_COUNT`), không trình bày như điểm TOEIC 10–990 của Full Test.
- Chống tạo result trùng khi retry: frontend giữ key trong `sessionStorage` đến khi nhận xác nhận thành công; backend khóa hàng user trong transaction khi xử lý submit và `test_result.submission_key` có unique constraint. Key trùng chỉ replay kết quả của cùng user/test/assignment/source result; ngữ cảnh khác bị từ chối. Lượt làm lại chủ động là attempt mới với UUID mới. Cơ chế idempotency hoạt động cùng ExamSession, không thay thế session lưu nháp.
- ETS quy định điểm scaled 5–495 cho mỗi section; raw-to-scaled conversion được xây dựng theo từng test form qua equating. Nếu không có bảng chuyển đổi được phép cho đúng form, điểm web phải gắn nhãn **ước tính**, không gọi “điểm ETS chính xác”. Nguồn: [ETS format](https://www.ets.org/content/ets-org/language-master/in/home/toeic/test-takers/about/listening-reading.html), [ETS Examinee Handbook](https://www.ets.org/content/dam/ets-org/fr/pdfs/toeic/toeic-listening-reading-test-examinee-handbook.pdf).

## 7. Giáo viên và lớp học

### Tạo lớp và tham gia

1. TEACHER tạo lớp với tên và mô tả tùy chọn; server cấp mã mời (`Class Code`) đủ khó đoán. Chủ lớp có thể sửa tên/mô tả trong phạm vi lớp sở hữu, xoay mã mới (`POST /api/classrooms/{classroomId}/join-code/rotate`), đăng thông báo lên Bảng tin lớp học (`POST /api/classrooms/{classroomId}/announcements` — gửi thông báo in-app và gửi email HTML kiểu Google Classroom tới các học viên trong lớp), hoặc mời hàng loạt học viên qua danh sách Gmail (`POST /api/classrooms/{classroomId}/invitations`).
2. Khi giáo viên mời qua danh sách Gmail: những địa chỉ Gmail đã có tài khoản học viên (`ROLE_USER`) được tự động thêm và duyệt thẳng (`APPROVED`) vào lớp kèm thông báo in-app và email; những địa chỉ chưa có tài khoản nhận email lời mời kèm mã lớp và nút dẫn tới `/classrooms?joinCode=<MÃ_LỚP>`. Học viên cũng có thể tự nhập mã lớp để gửi yêu cầu tham gia (`PENDING`).
3. Giáo viên duyệt => `APPROVED`, từ chối/gỡ => không còn quyền xem nội dung lớp; chặn => `BLOCKED` và từ chối truy cập/nộp.
4. Giáo viên xem roster theo trạng thái, tìm kiếm; mọi member action chỉ áp dụng trong lớp do giáo viên đó sở hữu.
5. Tài liệu lớp: giáo viên owner tải PDF tối đa 10 MiB; backend kiểm tra chữ ký PDF và marker kết thúc, quota 512 MiB/lớp (cấu hình `CLASSROOM_STORAGE_QUOTA_BYTES`), tách upload Cloudinary ra ngoài lock DB bằng `TransactionTemplate` rồi mới khóa hàng classroom khi kiểm tra quota và lưu bản ghi (`raw/private`). PDF tải từ form Giao bài tập gắn `assignmentAttachment = true` và `notify = false` để tách biệt khỏi mục Tài liệu lớp. Teacher owner và student có membership APPROVED mới xem danh sách; giao diện ưu tiên **Xem trước trực tiếp trên trình duyệt** (`GET /api/classrooms/{classroomId}/materials/{materialId}/preview` trả `application/pdf` inline). Chỉ khi preview trực tiếp thất bại, giao diện mới dùng Google Viewer với link ký; tải PDF vẫn dùng `GET .../download` cấp URL signed attachment 5 phút. Khi giáo viên xóa tài liệu (`DELETE .../materials/{materialId}`), backend chặn nếu đang gắn với bài tập đang mở, ngược lại xóa cứng bản ghi DB và xóa tệp PDF trên Cloudinary.
6. Khi giáo viên giao bài tập mới (`POST /api/classrooms/{classroomId}/assignments`) hoặc cập nhật hạn nộp (`PATCH /api/classrooms/assignments/{assignmentId}`), hệ thống tự động tạo thông báo in-app đồng thời gửi **Email thông báo kiểu Google Classroom** (qua `ClassroomEmailService` dùng cấu hình `MAIL_USERNAME`, `MAIL_PASSWORD`, `FRONTEND_URL`) tới Gmail của toàn bộ học viên `APPROVED` trong lớp kèm nút **"Mở bài tập ngay"**.

### Đề và bài tập

- Giáo viên tạo, sửa, xóa và publish đề riêng trong studio được scope theo lớp do mình sở hữu; đề được lưu trong `Test` cùng `classroom_id`/`owner_teacher_id`, không tạo mô hình đề thứ hai. Đề lớp không thể VIP và không lọt catalog chung. Học sinh chỉ xem/làm khi membership APPROVED; assignment có thể dùng đề hệ thống PUBLISHED không VIP hoặc đề PUBLISHED của chính lớp đó.
- Assignment gồm tiêu đề, hướng dẫn, test nguồn, thời điểm mở nếu có, deadline, late policy, số lần làm tối đa và trạng thái. Các chính sách chưa có trong mô tả cần cấu hình/chốt.
- Giáo viên có thể sửa nội dung/deadline hoặc gia hạn; giữ lịch sử và submission hiện có. Khi giáo viên xóa bài tập (`DELETE /api/classrooms/assignments/{assignmentId}`), hệ thống gỡ `assignment_id = NULL` trên `test_result`/`exam_session` để giữ nguyên lịch sử thi của học viên, xóa `assignment_submission` + `assignment` + `material` đính kèm riêng (`assignment_attachment = true`) và dọn sạch các tệp PDF trên Cloudinary.
- Submission mới phải resolve assignment còn active; bài tập PDF (`test_id = null, material_id != null`) nộp vào `assignment_submission` và tự động dọn tệp cũ trên Cloudinary khi nộp lại.
- Assignment hiện giao toàn bộ Test, không có cấu hình Part; backend từ chối submit assignment nếu client gửi filter `partId`/`partIds`/`partNumbers`. Luyện Part cá nhân không gắn assignment vẫn giữ nguyên.
- Học sinh chỉ xem assignment nếu membership còn APPROVED và assignment thuộc lớp đó.

### Deadline và submission

- Mọi so sánh deadline phải thống nhất timezone nghiệp vụ; frontend hiển thị Asia/Ho_Chi_Minh. Hiện tại API/schema dùng `LocalDateTime` không offset để tương thích; backend đặt JVM timezone qua `APP_BUSINESS_TIME_ZONE` (mặc định `Asia/Ho_Chi_Minh`) và Hibernate JDBC dùng cùng giá trị. Không đổi timezone giữa môi trường có cùng dữ liệu; chuyển sang timestamp có offset/UTC cần migration và xác minh dữ liệu hiện có.
- Hai chế độ late policy: `REJECT_AFTER_DEADLINE` (không nhận submit) hoặc `ACCEPT_AND_MARK_LATE` (nhận nhưng gắn LATE, lưu submittedAt). Chủ dự án cần chọn mặc định; không triển khai một chế độ ngầm.
- So sánh thời điểm server nhận request, không tin đồng hồ client. Ghi nhận lần cuối/nộp thay thế theo attempt policy.
- Khi nhận submission, tính và lưu cờ trễ cùng deadline snapshot trên `TestResult`; báo cáo dùng cờ này thay vì suy diễn từ `created_at` có thể có precision khác.
- Cập nhật deadline/late policy, lưu trữ assignment và ghi nhận submission khóa cùng hàng assignment trong transaction; submit refresh dữ liệu sau khi lấy khóa rồi mới áp late policy và lưu deadline snapshot. Nhờ vậy mỗi lượt nộp được quyết định theo một phiên bản policy đã commit, không theo entity cũ đang nằm trong persistence context.
- Trạng thái roster/report có thể là `NOT_SUBMITTED`, `SUBMITTED`, `LATE`, `GRADED`; bài hết hạn mà chưa nộp hiển thị `MISSING` tính từ assignment/member, không phải một kết quả giả.
- Báo cáo lớp hiển thị danh sách đã nộp/chưa nộp/trễ; sort theo điểm tăng/giảm hoặc tên A–Z/Z–A. Định nghĩa xử lý điểm chưa chấm/null khi sort.
- Mốc đã triển khai: trên trang Lớp học (`ClassroomsPage.jsx`), thẻ tổng quan điểm số của học viên (`studentGradeSummary`) tính trung bình các bài tập đã nộp có điểm số (`myLatestScore` khác null, áp dụng cho cả bài thi TOEIC và bài nộp PDF đã được giáo viên nhập điểm `0–990`); riêng API `GET .../summary` trên backend cho bài tập đề thi TOEIC tính từ các `TestResult` đã được nhận xét và có điểm của học viên đang `APPROVED`.

## 8. Thông báo và thống kê

- Tạo in-app notification tự động theo các luồng nghiệp vụ:
  - **Học tập & Đề thi**: chào mừng tài khoản mới (`WELCOME`), hoàn thành bài thi Full Test hoặc luyện tập theo Part (`EXAM_RESULT` kèm điểm số và liên kết `/results/{resultId}`), kiểm duyệt gỡ bình luận vi phạm (`COMMENT_MODERATED`).
  - **Lớp học & Bài tập**: học viên gửi yêu cầu tham gia lớp (`CLASSROOM_JOIN_REQUEST` gửi cho giáo viên chủ nhiệm), giáo viên duyệt/cập nhật trạng thái thành viên (`CLASSROOM_MEMBER_APPROVED`, `CLASSROOM_MEMBER_STATUS`), giáo viên đăng tài liệu PDF mới (`CLASSROOM_MATERIAL`), giáo viên giao bài tập mới (`ASSIGNMENT_CREATED`), cập nhật hạn nộp (`ASSIGNMENT_DEADLINE_CHANGED`), học viên nộp bài tập lớp (`ASSIGNMENT_SUBMITTED` gửi cho giáo viên), và giáo viên gửi nhận xét bài làm (`ASSIGNMENT_FEEDBACK`).
  - **Thương mại & Tài khoản**: mở khóa đề VIP thành công (`TEST_VIP_PURCHASE`), xác nhận thanh toán phí đăng ký giáo viên (`TEACHER_APPLICATION_PAYMENT` cho ứng viên và `TEACHER_APPLICATION_SUBMITTED` cho toàn bộ Admin), duyệt/từ chối hồ sơ giáo viên (`TEACHER_APPLICATION`), và đổi/thiết lập mật khẩu (`ACCOUNT_SECURITY`).
- Notification của lớp học chỉ gửi tới thành viên đang `APPROVED` tại thời điểm sự kiện (hoặc giáo viên chủ nhiệm lớp); mỗi thông báo có deep link nội bộ, trạng thái unread/read, phân loại danh mục (`EXAM`, `ASSIGNMENT`, `CLASSROOM`, `PAYMENT`, `SYSTEM`), thời gian định dạng theo `Asia/Ho_Chi_Minh` và hỗ trợ đánh dấu đã đọc hoặc xóa dọn hộp thư.
- Tab hiển thị gửi heartbeat khi đang authenticated và document visible; client nhịp 60 giây, server chỉ ghi tối đa một lần/phút/user. Không gửi route/action/question.
- Admin overview đếm user duy nhất có `last_seen_at` trong 5 phút và chưa khóa; đây là presence ước lượng, không đồng nghĩa với user active trong ngày.
- Lượt submit mỗi ngày lấy từ `test_result.created_at`, gồm full/part/assignment/review lại; lượt bắt đầu lấy từ `exam_session.started_at`. Resume session không tạo lượt bắt đầu mới; hủy/expire vẫn là lần bắt đầu. Nhóm ngày theo `APP_REPORTING_TIME_ZONE` (mặc định `Asia/Ho_Chi_Minh`) và trả cả ngày không có lượt.
- Màn dashboard cho chọn ngày bắt đầu/kết thúc; API chặn khoảng sai, ngày tương lai và khoảng dài hơn 367 ngày. Aggregate không trả PII.

## 9. Luyện nghe chép chính tả

- Tải riêng context Listening qua API dictation đã xác thực; API chỉ trả transcript cần cho bài luyện, không trả options, answer key hoặc explanation. VIP/classroom access vẫn được xác minh tại server.
- Chọn audio/context hợp lệ, nghe theo câu/đoạn, nhập nội dung nghe được, cho phép phát lại theo giới hạn cài đặt.
- So sánh văn bản theo từng vế câu (`.`, `,`, `;`, `:`, `?`, `!`) sau chuẩn hóa dấu câu/khoảng trắng: khi người học nhấn "Kiểm tra kết quả" hoặc nhấn `Enter` (`Ctrl + Enter`), hệ thống hiển thị đáp án đến hết dấu câu của vế xa nhất đang gõ (tô đậm màu xanh lá các từ gợi ý trong vế đó) và che toàn bộ phần còn lại phía sau bằng `*****`.
- Khi người học bấm chuột hoặc gõ tiếp vào ô nhập liệu, khung kết quả bên dưới tự động ẩn đi để người học luyện gõ theo trí nhớ và chỉ hiển thị lại khi nhấn `Enter` (`Ctrl + Enter`) hoặc nút "Kiểm tra kết quả" tiếp theo; hỗ trợ nút `Skip` (`Bỏ qua vế này`) và 2 tùy chọn `Hiển thị đáp án đến dấu câu` / `Hiển thị toàn bộ đáp án`.
- Lưu tiến trình/độ chính xác nếu người dùng đăng nhập; nếu không, cần nêu chính sách local storage và quyền riêng tư.
- Chỉ sử dụng audio/transcript mà hệ thống có quyền lưu trữ/phân phối.

## 10. Đánh giá đầu vào và lộ trình học (đề xuất)

1. Học viên khai báo mục tiêu điểm và ngày dự thi (tùy chọn), rồi làm bài diagnostic được gắn nhãn rõ đây không phải điểm thi chính thức.
2. Hệ thống tổng hợp độ chính xác/thời gian theo Part và loại câu từ kết quả hợp lệ; diagnostic không làm thay đổi lịch sử mock test.
3. Study plan đề xuất các buổi luyện dựa trên phần yếu, thời gian còn lại và khối lượng học viên chọn; học viên có thể sửa/bỏ mục tiêu.
4. Mỗi gợi ý phải giải thích lý do (“Part 3 accuracy thấp”), không tuyên bố đảm bảo đạt điểm.

## 11. Sổ câu sai và ôn tập ngắt quãng (đề xuất)

- Sau khi bài được nộp/chấm, thêm câu sai/bỏ trống vào danh sách ôn theo question version.
- Câu đã nắm có thể đánh dấu/ẩn; câu đang lỗi hoặc đã thay version cần báo trạng thái, không đưa đáp án lỗi tiếp tục luyện.
- Scheduler tăng dần khoảng cách khi trả lời đúng và rút ngắn khi sai; thuật toán/lịch cụ thể là cấu hình sản phẩm cần duyệt.
- Lượt ôn là practice activity riêng, không ghi đè score/history của lần thi gốc.

## 12. Tiếp tục phiên thi (đã nối code; cần xác minh tích hợp DB)

1. Backend tạo session gắn user, test snapshot, assignment/source result tùy chọn và câu hỏi được xác định từ dữ liệu server; lưu lựa chọn định kỳ qua autosave.
2. Mỗi lần lưu kiểm tra owner, session TTL, quyền VIP, assignment membership/deadline/late policy và fingerprint nội dung đề. Với assignment, backend khóa hàng membership APPROVED trong giao dịch khi autosave/nộp; thao tác giáo viên đổi trạng thái cùng membership cũng lấy khóa đó để không thể commit hai quyết định trái nhau đồng thời. Không chấp nhận câu hỏi ngoài session hoặc giá trị ngoài A–D.
3. Khi người dùng bị sự cố tải lại trang (F5/reload) hoặc mở lại cùng phạm vi đang làm dở, frontend gọi `POST /api/exam/sessions` với `restartActive: false` để tự động tiếp nối phiên `ACTIVE` hiện hành mà không bật hộp thoại làm gián đoạn; toàn bộ câu trả lời đã chọn (`sessionData.answers` kết hợp bản sao tức thời trong `sessionStorage`), các câu đánh dấu (`flaggedQuestions`), Part đang mở và đồng hồ đếm ngược/đếm tiến (`startedAt`/`remainingSeconds`) đều được khôi phục nguyên vẹn.
4. Khi người dùng chủ động nhấn "Thoát phòng thi" (hoặc nút Back trình duyệt) và xác nhận "Rời khỏi bài thi" không nộp, frontend gọi `DELETE /api/exam/sessions/{sessionId}` để chuyển trạng thái phiên sang `CANCELLED`, xóa dữ liệu nháp trên server và xóa `sessionStorage` để hủy bỏ hoàn toàn phiên làm bài đó.
5. Full test và assignment dùng đồng hồ đếm ngược tối đa 120 phút; assignment `REJECT_AFTER_DEADLINE` dừng đồng hồ trước deadline 2 giây để gửi request trong hạn. Với `ACCEPT_AND_MARK_LATE`, autosave và submit được phép đến khi session hết TTL (tối đa 24 giờ sau deadline), timer không vượt quá TTL còn lại và backend đánh dấu lần nộp trễ; với policy từ chối, backend không cho autosave/submit sau deadline. Luyện Part/wrong-answer dùng stopwatch và giữ nháp 24 giờ.
6. Nộp bài truyền sessionId; backend dùng elapsed time server và snapshot đáp án khi đã hết giờ. Trước hết giờ, snapshot cuối cùng được validate/lưu atomically cùng submit. Submit idempotent; session lưu status/result để chặn làm lặp sai phạm vi.
7. Dữ liệu session không chứa answer key. Cleanup job chạy mỗi 5 phút, expire session active hết TTL và xóa answer/target drafts; submit hoặc hủy lượt cũng xóa draft ngay. Giới hạn tổng session khác phạm vi chưa có.

## 13. Báo lỗi nội dung và quản lý phiên bản (đề xuất)

- Học viên có thể báo lỗi loại câu/đáp án, audio, ảnh, transcript hoặc explanation; gửi question ID/version và ghi chú ngắn.
- Admin xem queue, đánh dấu đang xem/đã sửa/không phải lỗi, lưu reviewer và resolution.
- Khi đề có attempt, chỉnh sửa nội dung/answer key phải tạo revision mới hoặc có snapshot; review cũ vẫn hiển thị đúng nội dung và đáp án tại thời điểm thi.
- Giới hạn tần suất báo lỗi và không cho người báo trực tiếp sửa đề.

## 14. Nhắc học và báo cáo thương mại (đề xuất)

- Học viên tự bật/tắt nhắc ôn/nhắc deadline theo loại/kênh có hỗ trợ; quiet hours theo timezone user. Transaction status và thông báo bảo mật tuân policy bắt buộc.
- Hạn chế notification trùng: khi gia hạn bài, cập nhật cùng assignment event hoặc tạo một thông báo mới có nội dung rõ; không gửi nhắc cũ với deadline sai.
- Funnel quản trị dùng event tổng hợp: catalog view → checkout tạo → thanh toán confirmed → bắt đầu đề → submit. Phân biệt số người dùng duy nhất với số event.
- Chọn retention/consent; không cần lưu từng đáp án hoặc nội dung bài học để tính conversion.

## 15. Quản trị và hồ sơ

- Admin soạn draft, kiểm tra, publish; xóa theo policy. Update/delete phải giữ media còn tham chiếu và chỉ dọn media bỏ dùng.
- Admin khóa/mở tài khoản; backend kiểm tra trạng thái khóa trên mọi thao tác cần auth.
- Payment chỉ đổi sang thành công sau xác minh server; entitlement cập nhật cùng giao dịch an toàn.
- Hồ sơ chỉ cập nhật user hiện tại; đổi mật khẩu local xác minh mật khẩu cũ và lưu BCrypt. Google-only account chưa có mật khẩu được đặt mật khẩu một lần sau khi xác minh lại bằng Google ID token còn mới tối đa 5 phút, subject trùng `google_sub`; lưu BCrypt và tăng `authVersion`, nên phải đăng nhập lại. Không lưu password hoặc Google ID token trong localStorage/sessionStorage.

## 16. Bất biến bảo mật xuyên luồng

- Mỗi request kiểm tra trạng thái locked/quyền và scope dữ liệu theo actor; không dựa vào menu, form, `userId` hoặc `classId` từ browser.
- Exam session/submit dùng thời gian và answer key server-side; không trả đáp án trước submit, không chấp nhận score tự khai, không tạo kết quả trùng khi retry.
- Catalog chỉ trả metadata public. Trước tải nội dung/media VIP, server kiểm tra entitlement vĩnh viễn đã cấp cho user; lớp học kiểm tra membership/ownership mỗi lần truy cập.
- PayOS return trên browser chỉ phục vụ trải nghiệm chuyển hướng. Chỉ webhook PayOS được xác minh HMAC-SHA256 (hoặc đồng bộ trực tiếp từ PayOS API) và đối chiếu với đơn trong DB mới cập nhật trạng thái/cấp quyền; callback xử lý lặp phải an toàn.
- Upload kiểm tra type/content/size/quota và quyền; xóa media cần xác nhận asset thuộc provider namespace, ownership và không còn tham chiếu.
- Registration/login/password, payment/entitlement, thay đổi role/status, duyệt giáo viên và thao tác đề/lớp quan trọng cần tạo audit event tối thiểu nhưng không log secret/credential. Code ghi nhận registration/login success/failure, đổi/đặt mật khẩu, payment/entitlement IPN, user lock/unlock, teacher review, đề, membership, assignment, feedback và tài liệu; auth event không lưu identifier.
- Nếu đổi JWT bearer sang cookie hoặc thêm refresh token, cập nhật threat model CSRF/XSS/session và API/UI cùng lúc trước khi release.
- Chi tiết threat model/checklist: `docs/06_SECURITY_SPEC.md`.

