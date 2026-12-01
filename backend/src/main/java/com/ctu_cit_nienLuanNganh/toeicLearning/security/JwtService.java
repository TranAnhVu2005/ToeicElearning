package com.ctu_cit_nienLuanNganh.toeicLearning.security;

import com.ctu_cit_nienLuanNganh.toeicLearning.entity.User;
import jakarta.annotation.PostConstruct;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.security.Key;
import java.util.Base64;
import java.util.Date;
import java.util.function.Function;

/**
 * Service tạo và xác thực JWT (thuật toán HS256) cho luồng đăng nhập và {@link JwtAuthenticationFilter}.
 * Ngoài {@code subject} là {@code user.id} và hạn dùng, mỗi token còn nhúng claim {@code authVersion}
 * để có thể thu hồi tức thì mọi phiên cũ khi người dùng đổi mật khẩu, bị khóa hoặc đổi vai trò.
 */
@Service
public class JwtService {

    // Khóa bí mật mã hóa Base64 (>= 32 bytes sau decode) đọc từ jwt.secret
    @Value("${jwt.secret}")
    private String SECRET_KEY;

    // Thời hạn sống của token tính bằng mili-giây đọc từ jwt.expiration
    @Value("${jwt.expiration}")
    private long EXPIRATION_TIME;

    // Fail-fast lúc khởi động nếu JWT_SECRET không hợp lệ hoặc JWT_EXPIRATION <= 0
    @PostConstruct
    void validateConfiguration() {
        if (EXPIRATION_TIME <= 0) {
            throw new IllegalStateException("JWT_EXPIRATION must be a positive duration in milliseconds");
        }
        try {
            getSignInKey();
        } catch (RuntimeException exception) {
            throw new IllegalStateException("JWT_SECRET must be Base64 and decode to at least 32 bytes");
        }
    }

    // Sinh JWT chứa subject = userId và claim authVersion hiện tại của tài khoản
    public String generateToken(User user)
    {
        return Jwts.builder()
                .setSubject(user.getId())
                .claim("authVersion", user.getAuthVersion() == null ? 0 : user.getAuthVersion())
                .setIssuedAt(new Date(System.currentTimeMillis()))
                .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION_TIME))
                .signWith(getSignInKey(), SignatureAlgorithm.HS256)
                .compact();
    }

    private Key getSignInKey(){
        byte[] keyBytes = Base64.getDecoder().decode(SECRET_KEY);
        return Keys.hmacShaKeyFor(keyBytes);
    }

    private Claims extractAllClaims(String token){
        return Jwts.parserBuilder()
                .setSigningKey(getSignInKey())
                .build()
                .parseClaimsJws(token)
                .getBody();
    }

    private <T> T extractClaim(String token, Function<Claims, T> claimsResolver)
    {
        final Claims claims = extractAllClaims(token);
        return claimsResolver.apply(claims);
    }

    // Lấy userId (subject) từ JWT
    public String extractUserId(String token){
        return extractClaim(token, claims -> claims.getSubject());
    }

    // Lấy thời điểm hết hạn của JWT
    public Date extractExpiration(String token)
    {
        return extractClaim(token, claims -> claims.getExpiration());
    }

    // Đọc claim role nếu có (quyền thực tế vẫn ưu tiên đọc từ User.role trong DB ở JwtAuthenticationFilter)
    public String extractRole(String token)
    {
        return extractClaim(token, claims -> claims.get("role", String.class));
    }

    // Kiểm tra token đã quá hạn hay chưa
    public boolean isTokenExpired(String token)
    {
        return extractExpiration(token).before(new Date());
    }

    /**
     * Xác thực toàn diện token đối với bản ghi {@link User} vừa nạp từ DB:
     * khớp {@code userId}, chưa hết hạn và {@code authVersion} trong token phải trùng với
     * {@code user.getAuthVersion()} hiện tại trong DB.
     */
    public boolean isTokenValid(String token, User user)
    {
        final String userId = extractUserId(token);
        Integer tokenVersion = extractClaim(token, claims -> claims.get("authVersion", Integer.class));
        int currentVersion = user.getAuthVersion() == null ? 0 : user.getAuthVersion();
        return userId.equals(user.getId()) && !isTokenExpired(token)
                && (tokenVersion == null ? currentVersion == 0 : tokenVersion == currentVersion);
    }
}
