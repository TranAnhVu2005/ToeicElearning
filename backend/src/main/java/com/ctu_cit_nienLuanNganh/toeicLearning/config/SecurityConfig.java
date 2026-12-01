package com.ctu_cit_nienLuanNganh.toeicLearning.config;

import com.ctu_cit_nienLuanNganh.toeicLearning.security.JwtAccessDeniedHandler;
import com.ctu_cit_nienLuanNganh.toeicLearning.security.JwtAuthenticationEntryPoint;
import com.ctu_cit_nienLuanNganh.toeicLearning.security.JwtAuthenticationFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.http.HttpMethod;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.beans.factory.annotation.Value;

import java.util.Arrays;
import java.util.List;

/**
 * Cấu hình bảo mật trung tâm của Spring Security theo mô hình stateless JWT Bearer.
 * Nguyên tắc cốt lõi:
 * - Deny-by-default: mọi endpoint đều yêu cầu xác thực ({@code anyRequest().authenticated()}) trừ danh sách public khai báo tường minh.
 * - Gắn {@link JwtAuthenticationFilter} trước {@code UsernamePasswordAuthenticationFilter} để đọc token và nạp principal.
 * - Chuẩn hóa lỗi 401/403 qua {@link JwtAuthenticationEntryPoint} và {@link JwtAccessDeniedHandler}.
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity // Bật kiểm tra phân quyền mức method (@PreAuthorize) nếu controller cần
@RequiredArgsConstructor
public class SecurityConfig {
    private final JwtAuthenticationFilter jwtAuthFilter;
    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    private final JwtAccessDeniedHandler jwtAccessDeniedHandler;

    @Value("${app.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173}")
    private String allowedOrigins;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    /**
     * Khai báo chuỗi filter bảo mật HTTP:
     * - CORS theo whitelist origin; tắt CSRF vì dùng Bearer header thay vì cookie tự gửi.
     * - Danh sách public routes: đăng ký/đăng nhập/Google OAuth, AI chat/TTS không cần đăng nhập (riêng voice-chat bắt buộc đăng nhập),
     *   catalog đề thi/access/parts/comments, media local fallback, và webhook/return URL từ cổng PayOS.
     * - Nhóm quản trị {@code /api/admin/**} khóa cứng {@code ROLE_ADMIN}; mọi route còn lại phải có JWT hợp lệ.
     * - Bổ sung security headers: chặn nhúng iframe (DENY), HSTS, Referrer-Policy và chỉ mở microphone cho chính origin phục vụ tính năng voice chat.
     */
    @Bean
    SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                // API hiện dùng JWT Bearer trong Authorization header, không xác thực bằng cookie tự gửi.
                .csrf(csrf -> csrf.disable())
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST,
                                "/api/auth/register",
                                "/api/auth/login",
                                "/api/auth/google",
                                "/api/ai/chat",
                                "/api/ai/tts").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/ai/voice-chat").authenticated()
                        .requestMatchers(HttpMethod.GET,
                                "/api/exam/list",
                                "/api/exam/*/access",
                                "/api/exam/*/parts/*",
                                "/api/exam/*/comments",
                                "/api/media/local/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/exam/*/dictation").authenticated()
                        .requestMatchers(HttpMethod.POST,
                                "/api/payments/payos/webhook",
                                "/api/payments/webhook").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/payments/payos/return").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/exam/*").authenticated()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/user/**").authenticated()
                        .anyRequest().authenticated()
                )
                .sessionManagement(session -> session.sessionCreationPolicy((SessionCreationPolicy.STATELESS)))
                .headers(headers -> headers
                        .frameOptions(frame -> frame.deny())
                        .httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(false))
                        .referrerPolicy(referrer -> referrer.policy(
                                ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .permissionsPolicyHeader(policy -> policy.policy("camera=(), microphone=(self), geolocation=()")))
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(jwtAuthenticationEntryPoint)
                        .accessDeniedHandler(jwtAccessDeniedHandler)
                )
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    /**
     * Cấu hình CORS: gom origin từ {@code app.cors.allowed-origins} và {@code app.frontend-url},
     * loại bỏ giá trị mẫu và cấm tuyệt đối wildcard {@code *} (fail-fast lúc khởi động nếu cấu hình sai).
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(){
        CorsConfiguration config = new CorsConfiguration();
        java.util.LinkedHashSet<String> originSet = new java.util.LinkedHashSet<>();
        Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty() && !origin.contains("your-frontend-domain.example"))
                .forEach(originSet::add);
        if (frontendUrl != null && !frontendUrl.isBlank() && !frontendUrl.contains("your-frontend-domain.example")) {
            String normalizedFrontend = frontendUrl.trim();
            if (normalizedFrontend.endsWith("/")) {
                normalizedFrontend = normalizedFrontend.substring(0, normalizedFrontend.length() - 1);
            }
            originSet.add(normalizedFrontend);
        }
        if (originSet.isEmpty()) {
            originSet.add("http://localhost:5173");
            originSet.add("http://127.0.0.1:5173");
        }
        List<String> origins = List.copyOf(originSet);
        if (origins.isEmpty() || origins.contains("*") || origins.stream().anyMatch(origin -> origin.contains("*"))) {
            throw new IllegalStateException("APP_CORS_ALLOWED_ORIGINS must contain exact origins and cannot use wildcards");
        }
        config.setAllowedOrigins(origins);
        config.setAllowedMethods(Arrays.asList("GET","POST","PUT","PATCH","DELETE","OPTIONS"));
        config.setAllowedHeaders(Arrays.asList("Authorization","Content-Type", "X-Auth-Token", "Origin", "Accept"));
        config.setExposedHeaders(List.of("Authorization"));
        config.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**",config);
        return source;
    }

    // Bean băm và kiểm tra mật khẩu người dùng bằng thuật toán BCrypt
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
