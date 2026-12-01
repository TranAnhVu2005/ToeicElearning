package com.ctu_cit_nienLuanNganh.toeicLearning.repository;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.base.BaseRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Truy vấn tài khoản người dùng (User), phục vụ đăng nhập/xác thực JWT, hồ sơ cá nhân và quản trị user của Admin.
 */
@Repository
public interface UserRepository extends BaseRepository<User, String> {

    // Nạp sẵn role cùng user khi đăng nhập bằng email (không phân biệt hoa/thường và bỏ khoảng trắng thừa).
    @Query("SELECT u FROM User u LEFT JOIN FETCH u.role WHERE LOWER(TRIM(u.userEmail)) = LOWER(TRIM(:email))")
    Optional<User> findByUserEmailWithRole(@Param("email") String email);

    // Nạp sẵn role cùng user khi đăng nhập bằng tài khoản Google OAuth2 (googleSub).
    @Query("SELECT u FROM User u LEFT JOIN FETCH u.role WHERE u.googleSub = :googleSub")
    Optional<User> findByGoogleSubWithRole(@Param("googleSub") String googleSub);

    // Nạp sẵn role cùng user khi đăng nhập hoặc tra cứu theo số điện thoại.
    @Query("SELECT u FROM User u LEFT JOIN FETCH u.role WHERE TRIM(u.userNumberphone) = TRIM(:numberPhone)")
    Optional<User> findByUserNumberPhoneWithRole(@Param("numberPhone") String numberPhone);

    // Lấy thông tin user kèm role theo id (dùng trong JwtAuthenticationFilter và các service cần kiểm tra quyền).
    @Query("SELECT u FROM User u LEFT JOIN FETCH u.role WHERE u.id = :id")
    Optional<User> findByIdWithRole(@Param("id") String id);

    // Khóa dòng user khi thực hiện thay đổi nhạy cảm (khóa/mở khóa tài khoản, đổi mật khẩu, nâng vai trò giáo viên, tăng authVersion).
    // Dùng native SQL SELECT ... FOR UPDATE vì Hibernate 7.4 sinh "FOR UPDATE OF alias" gây lỗi cú pháp trên MariaDB;
    // hàm chạy trong transaction của service nên role vẫn có thể lazy-load khi cần.
    @Query(value = "SELECT u.* FROM `user` u WHERE u.id = :id FOR UPDATE", nativeQuery = true)
    Optional<User> findByIdWithRoleForUpdate(@Param("id") String id);

    Optional<User> findByUserEmail(String userEmail);
    Optional<User> findByUserNumberphone(String userNumberPhone);

    boolean existsByUserEmail(String userEmail);

    boolean existsByUserNumberphone(String userNumberphone);

    java.util.List<User> findByRole_RoleNameAndIsLockedFalse(String roleName);

    // Phục vụ Admin xem danh sách người dùng có phân trang và tìm kiếm theo tên, email hoặc số điện thoại
    // (khi keyword null hoặc rỗng thì điều kiện đầu trả về true để lấy toàn bộ danh sách).
    // Do câu chính dùng JOIN FETCH u.role, Hibernate không tự sinh được câu COUNT hợp lệ từ FETCH JOIN
    // nên bắt buộc phải tách riêng countQuery không có FETCH để phân trang chạy đúng.
    @Query(value = "SELECT u FROM User u JOIN FETCH u.role WHERE " +
            "(:keyword IS NULL OR :keyword = '' OR " +
            "LOWER(u.userName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "LOWER(u.userEmail) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
            "u.userNumberphone LIKE CONCAT('%', :keyword, '%'))",
            countQuery = "SELECT COUNT(u) FROM User u WHERE " +
                    "(:keyword IS NULL OR :keyword = '' OR " +
                    "LOWER(u.userName) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
                    "LOWER(u.userEmail) LIKE LOWER(CONCAT('%', :keyword, '%')) OR " +
                    "u.userNumberphone LIKE CONCAT('%', :keyword, '%'))")
    Page<User> findAllUsersWithRole(@Param("keyword") String keyword, Pageable pageable);
}
