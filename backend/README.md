# Backend TOEIC Learning

Backend là một ứng dụng Java 17 / Spring Boot 4.1.0 đóng gói WAR, dùng Spring Data JPA, Spring Security, JWT bearer và MySQL. Các module nghiệp vụ nằm dưới `src/main/java/com/ctu_cit_nienLuanNganh/toeicLearning/`; giữ module và convention hiện có khi thêm chức năng.

## Chạy local

- Cần Java 17 và MySQL.
- Tạo database local riêng và cấu hình `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` cùng các cấu hình cần cho tính năng đang chạy. Danh sách biến môi trường và security constraints nằm trong `docs/06_SECURITY_SPEC.md`.
- Từ thư mục `backend/`, chạy `mvnw.cmd spring-boot:run` trên Windows (hoặc `./mvnw spring-boot:run` trên Unix). Mặc định ứng dụng dùng port 8080 và database `toeiclearning` trên localhost (`application.properties` tự nạp `backend/.env` nhờ `spring.config.import`).
- Frontend dev mặc định cần origin `http://localhost:5173` hoặc `http://127.0.0.1:5173` trong CORS allowlist.

## Schema và dữ liệu

- Với database mới/trống, dùng `toeic_learning_fresh_install.sql` (đã đồng bộ hoàn toàn với **23 bảng/entity** hiện hành, tích hợp cột thanh toán PayOS, bài tập PDF & bảng `assignment_submission`, và bao gồm 20 bộ đề chính thức `PUBLISHED`: `ETS TOEIC 2026 - TEST 01` đến `TEST 10` và `YBM TOEIC 2026 - TEST 01` đến `TEST 10`). **Lưu ý:** file `toeic_learning_fresh_install.sql` có lệnh `DROP DATABASE IF EXISTS toeiclearning;` ở đầu script, chỉ chạy trên database mới/trống, tuyệt đối không chạy trên DB có dữ liệu cần giữ.
- `database_script.sql` và `database_script_20de.sql` là bootstrap/seed scripts cũ có `DROP DATABASE toeiclearning`; tuyệt đối không chạy trên database có dữ liệu cần giữ.
- Migration không phá hủy cho database hiện hữu nằm trong `migrations/` (`V20261031_01__add_classroom_description.sql`, `V20261031_02__sync_latest_schema.sql`, `V20261111_01__add_test_cover_image.sql`, `V20261112_01__add_test_comment.sql`, `V20261115_01__add_classroom_appearance.sql`, `V20261120_01__add_assignment_material.sql`, `V20261120_02__add_pdf_assignment_submission.sql`); trước khi chạy, kiểm tra schema đích, backup và nội dung migration. Không chạy script hoặc migration tự động như một phần của khởi động ứng dụng.

Hibernate hiện cấu hình `ddl-auto=update`; production profile có yêu cầu chặt hơn. Đối chiếu entity, migration và schema thực trước khi phát hành thay đổi dữ liệu. Xem [../docs/02_DATABASE.md](../docs/02_DATABASE.md) và [../docs/07_IMPLEMENTATION_STATUS.md](../docs/07_IMPLEMENTATION_STATUS.md).

Không ghi giá trị secret/config nhạy cảm vào README, log hoặc Git. Không bật SQL logging production; `JPA_SHOW_SQL` mặc định tắt.
