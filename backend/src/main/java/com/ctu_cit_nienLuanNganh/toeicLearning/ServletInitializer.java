package com.ctu_cit_nienLuanNganh.toeicLearning;

import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.servlet.support.SpringBootServletInitializer;

/**
 * Cấu hình khởi chạy ứng dụng khi đóng gói dạng file WAR triển khai lên Servlet container ngoài (như Tomcat).
 * Khi chạy trực tiếp bằng JAR nhúng thì điểm vào là {@link ToeicLearningApplication}.
 */
public class ServletInitializer extends SpringBootServletInitializer {

	// Trỏ Spring Boot về lớp cấu hình gốc ToeicLearningApplication
	@Override
	protected SpringApplicationBuilder configure(SpringApplicationBuilder application) {
		return application.sources(ToeicLearningApplication.class);
	}

}
