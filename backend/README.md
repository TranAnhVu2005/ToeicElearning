# Backend TOEIC Learning

Backend là một ứng dụng Java 17 / Spring Boot 4.1.0 đóng gói WAR, dùng Spring Data JPA, Spring Security, JWT bearer và MySQL. Các module nghiệp vụ nằm dưới `src/main/java/com/ctu_cit_nienLuanNganh/toeicLearning/`; giữ module và convention hiện có khi thêm chức năng.

## Chạy local

- Cần Java 17 và MySQL.
- Tạo database local riêng và cấu hình `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` cùng các cấu hình cần cho tính năng đang chạy. Danh sách biến môi trường và security constraints nằm trong `docs/06_SECURITY_SPEC.md`.
- Từ thư mục `backend/`, chạy `mvnw.cmd spring-boot:run` trên Windows (hoặc `./mvnw spring-boot:run` trên Unix). Mặc định ứng dụng dùng port 8080 và database `toeiclearning` trên localhost (`application.properties` tự nạp `backend/.env` nhờ `spring.config.import`).
- Frontend dev mặc định cần origin `http://localhost:5173` hoặc `http://127.0.0.1:5173` trong CORS allowlist.

## Schema và dữ liệu

- Dự án sử dụng duy nhất 1 file SQL thống nhất tại [../database/toeic_elearning.sql](../database/toeic_elearning.sql) (đồng bộ hoàn toàn với **23 bảng/entity** hiện hành, tích hợp PayOS, bài tập PDF & bảng `assignment_submission`, 3 vai trò, 7 Part và 20 bộ đề chính thức `PUBLISHED`: `ETS TOEIC 2026 - TEST 01..10` và `YBM TOEIC 2026 - TEST 01..10`).
- File không chạy `DROP DATABASE` mặc định (chạy trực tiếp được trên Cloud MySQL như Aiven/Railway/Clever Cloud; nếu chạy trên MySQL local chưa tạo DB thì bỏ comment 2 dòng `CREATE DATABASE`/`USE` ở đầu file) và **không chèn sẵn tài khoản người dùng** (tự đăng ký tài khoản trên web rồi dùng câu lệnh `UPDATE user` ở cuối file để nâng lên `ROLE_ADMIN`).

Hibernate hiện cấu hình `ddl-auto=update`; production profile có yêu cầu chặt hơn. Đối chiếu entity, migration và schema thực trước khi phát hành thay đổi dữ liệu. Xem [../docs/02_DATABASE.md](../docs/02_DATABASE.md) và [../docs/07_IMPLEMENTATION_STATUS.md](../docs/07_IMPLEMENTATION_STATUS.md).

Không ghi giá trị secret/config nhạy cảm vào README, log hoặc Git. Không bật SQL logging production; `JPA_SHOW_SQL` mặc định tắt.
