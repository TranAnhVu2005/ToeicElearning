package com.ctu_cit_nienLuanNganh.toeicLearning.security;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.Role;
import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import com.ctu_cit_nienLuanNganh.toeicLearning.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

/**
 * Bộ lọc JWT chạy một lần cho mỗi HTTP request (đứng trước {@code UsernamePasswordAuthenticationFilter}
 * trong {@link com.ctu_cit_nienLuanNganh.toeicLearning.config.SecurityConfig}).
 * Chịu trách nhiệm đọc Bearer token, đối chiếu tài khoản trong DB (trạng thái khóa và {@code authVersion}),
 * rồi gắn {@link User} entity làm principal vào {@link SecurityContextHolder}.
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final UserRepository userRepository;

    /**
     * Quy trình lọc từng request:
     * 1) Bỏ qua các endpoint đăng nhập/đăng ký/Google OAuth để tránh xử lý token cũ gửi kèm.
     * 2) Nếu có header {@code Authorization: Bearer ...}, tách {@code userId} và nạp User kèm Role từ DB.
     * 3) Chặn ngay tài khoản bị khóa ({@code isLocked = true}): trả thẳng HTTP 403 cùng mã lỗi {@code 2009}
     *    và ngắt filter chain (không cho vào controller).
     * 4) Kiểm tra chữ ký, hạn token và {@code authVersion} qua {@link JwtService#isTokenValid};
     *    nếu khớp thì nạp quyền {@code ROLE_*} và đặt {@link User} vào {@code SecurityContextHolder}.
     */
    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String requestUri = request.getRequestURI();
        if (requestUri != null && (requestUri.endsWith("/api/auth/login")
                || requestUri.endsWith("/api/auth/register")
                || requestUri.endsWith("/api/auth/google"))) {
            filterChain.doFilter(request, response);
            return;
        }

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7).trim();
        try {
            String userId = jwtService.extractUserId(token);
            if (userId != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                User user = userRepository.findByIdWithRole(userId).orElse(null);
                if (user != null && userId.equals(user.getId()) && !jwtService.isTokenExpired(token)) {
                    if (Boolean.TRUE.equals(user.getIsLocked())) {
                        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
                        response.setContentType("application/json;charset=UTF-8");
                        response.getWriter().write("{\"code\":2009,\"message\":\"Tài khoản của bạn đã bị khóa, vui lòng liên hệ quản trị viên\"}");
                        return;
                    }

                    if (jwtService.isTokenValid(token, user)) {
                        Role role = user.getRole();
                        String authority = role != null && role.getRoleName() != null
                                ? role.getRoleName() : "ROLE_USER";
                        if (!authority.startsWith("ROLE_")) {
                            authority = "ROLE_" + authority;
                        }

                        UsernamePasswordAuthenticationToken authentication =
                                new UsernamePasswordAuthenticationToken(
                                        user, null, Collections.singletonList(new SimpleGrantedAuthority(authority)));
                        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        SecurityContextHolder.getContext().setAuthentication(authentication);
                    }
                }
            }
        } catch (RuntimeException ignored) {
            // Token sai chữ ký/hết hạn giữ trạng thái chưa xác thực để EntryPoint xử lý 401; không ghi log token
        }

        filterChain.doFilter(request, response);
    }
}
