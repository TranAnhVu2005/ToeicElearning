package com.ctu_cit_nienLuanNganh.toeicLearning.config;

import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

/**
 * Cấu hình bean {@link ObjectMapper} (Jackson 2) dùng chung cho ứng dụng ở những nơi cần
 * inject {@code com.fasterxml.jackson.databind.ObjectMapper} (như xử lý ngày giờ ISO-8601
 * và bỏ qua field thừa từ payload ngoài).
 */
@Configuration
public class JacksonConfig {

    // Đăng ký ObjectMapper chính: serialize LocalDate/LocalDateTime theo chuỗi ISO thay vì mảng số, và bỏ qua thuộc tính lạ khi parse JSON
    @Bean
    @Primary
    public ObjectMapper objectMapper() {
        ObjectMapper mapper = new ObjectMapper();
        mapper.findAndRegisterModules();
        mapper.disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
        mapper.configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false);
        return mapper;
    }
}
