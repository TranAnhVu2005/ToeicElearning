package com.ctu_cit_nienLuanNganh.toeicLearning.config;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.extern.slf4j.Slf4j;
import org.apache.http.config.RegistryBuilder;
import org.apache.http.conn.DnsResolver;
import org.apache.http.conn.socket.ConnectionSocketFactory;
import org.apache.http.conn.socket.PlainConnectionSocketFactory;
import org.apache.http.conn.ssl.SSLConnectionSocketFactory;
import org.apache.http.impl.conn.PoolingHttpClientConnectionManager;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.ByteArrayOutputStream;
import java.io.DataOutputStream;
import java.io.InputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.Security;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Cấu hình bean {@link Cloudinary} dùng cho {@code CloudinaryService}.
 * Điểm đặc biệt của lớp này là tự gắn {@link PoolingHttpClientConnectionManager} kèm cơ chế
 * DNS fallback nhiều tầng (DNS hệ thống -> UDP DNS 8.8.8.8/1.1.1.1 -> DoH -> cache IPv4),
 * giúp upload ảnh/audio/PDF ổn định ngay cả khi DNS nội bộ của nhà mạng bị lỗi hoặc chặn.
 */
@Configuration
@Slf4j
public class CloudinaryConfig {

    private static final String[] PUBLIC_DNS_SERVERS = {"8.8.8.8", "1.1.1.1", "8.8.4.4", "1.0.0.1"};
    private static final Pattern IPV4_PATTERN = Pattern.compile("\"data\"\\s*:\\s*\"((?:[0-9]{1,3}\\.){3}[0-9]{1,3})\"");
    // Lưu cache các IPv4 đã phân giải thành công để dùng làm phương án cuối khi mạng chập chờn
    private static final Map<String, List<byte[]>> RESOLVED_IPV4_CACHE = new ConcurrentHashMap<>();

    @Value("${cloudinary.cloud-name}")
    private String cloudName;

    @Value("${cloudinary.api-key}")
    private String apiKey;

    @Value("${cloudinary.api-secret}")
    private String secretKey;

    /**
     * Khởi tạo client Cloudinary với HTTPS mặc định, timeout 30 giây và HTTP connection pool
     * sử dụng {@link #createFallbackDnsResolver()}.
     */
    @Bean
    public Cloudinary cloudinary() {
        try {
            // Tắt cache kết quả phân giải DNS thất bại (negative TTL = 0) để thử lại được ngay khi mạng phục hồi
            Security.setProperty("networkaddress.cache.negative.ttl", "0");
        } catch (Exception ignored) {
        }

        PoolingHttpClientConnectionManager connectionManager = new PoolingHttpClientConnectionManager(
                RegistryBuilder.<ConnectionSocketFactory>create()
                        .register("http", PlainConnectionSocketFactory.getSocketFactory())
                        .register("https", SSLConnectionSocketFactory.getSocketFactory())
                        .build(),
                null,
                null,
                createFallbackDnsResolver(),
                -1,
                TimeUnit.MILLISECONDS
        );
        connectionManager.setMaxTotal(50);
        connectionManager.setDefaultMaxPerRoute(20);

        return new Cloudinary(ObjectUtils.asMap(
                "cloud_name", cloudName == null ? "" : cloudName.trim(),
                "api_key", apiKey == null ? "" : apiKey.trim(),
                "api_secret", secretKey == null ? "" : secretKey.trim(),
                "secure", true,
                "timeout", 30000,
                "properties", ObjectUtils.asMap("connectionManager", connectionManager)
        ));
    }

    /**
     * Tạo bộ phân giải tên miền dự phòng theo 4 bước:
     * 1) Thử DNS hệ thống và đẩy địa chỉ IPv4 lên đầu (tránh lỗi route IPv6 ở một số mạng local).
     * 2) Nếu UnknownHostException, gửi truy vấn UDP port 53 tới danh sách PUBLIC_DNS_SERVERS.
     * 3) Nếu UDP DNS cũng bị chặn, gọi DNS-over-HTTPS (DoH) qua IP trực tiếp 1.1.1.1 / 8.8.8.8.
     * 4) Cuối cùng dùng lại IPv4 đã từng phân giải trong RESOLVED_IPV4_CACHE trước khi báo lỗi.
     */
    private DnsResolver createFallbackDnsResolver() {
        return host -> {
            if (host == null || host.isBlank()) {
                throw new UnknownHostException("Empty host");
            }
            String normalizedHost = host.trim();
            try {
                InetAddress[] systemAddresses = InetAddress.getAllByName(normalizedHost);
                if (systemAddresses != null && systemAddresses.length > 0) {
                    Arrays.sort(systemAddresses, (a, b) -> {
                        boolean a4 = a instanceof Inet4Address;
                        boolean b4 = b instanceof Inet4Address;
                        return Boolean.compare(!a4, !b4);
                    });
                    List<byte[]> ipv4List = new ArrayList<>();
                    for (InetAddress address : systemAddresses) {
                        if (address instanceof Inet4Address) {
                            ipv4List.add(address.getAddress());
                        }
                    }
                    if (!ipv4List.isEmpty()) {
                        RESOLVED_IPV4_CACHE.put(normalizedHost, ipv4List);
                    }
                    return systemAddresses;
                }
            } catch (UnknownHostException ignored) {
                // Chuyển xuống các tầng DNS dự phòng bên dưới
            }

            for (String dnsServer : PUBLIC_DNS_SERVERS) {
                List<byte[]> ipv4Records = queryUdpDnsARecords(normalizedHost, dnsServer);
                if (!ipv4Records.isEmpty()) {
                    RESOLVED_IPV4_CACHE.put(normalizedHost, ipv4Records);
                    return toInetAddresses(normalizedHost, ipv4Records);
                }
            }

            List<byte[]> dohRecords = queryDohARecords(normalizedHost);
            if (!dohRecords.isEmpty()) {
                RESOLVED_IPV4_CACHE.put(normalizedHost, dohRecords);
                return toInetAddresses(normalizedHost, dohRecords);
            }

            List<byte[]> cached = RESOLVED_IPV4_CACHE.get(normalizedHost);
            if (cached != null && !cached.isEmpty()) {
                return toInetAddresses(normalizedHost, cached);
            }

            throw new UnknownHostException(normalizedHost);
        };
    }

    // Dựng mảng InetAddress gắn sẵn hostname để TLS SNI vẫn khớp chứng chỉ SSL của Cloudinary
    private InetAddress[] toInetAddresses(String host, List<byte[]> ipv4BytesList) throws UnknownHostException {
        InetAddress[] result = new InetAddress[ipv4BytesList.size()];
        for (int i = 0; i < ipv4BytesList.size(); i++) {
            result[i] = InetAddress.getByAddress(host, ipv4BytesList.get(i));
        }
        return result;
    }

    // Tự đóng gói gói tin DNS query bản ghi A (IPv4) gửi qua UDP port 53 tới DNS công cộng
    private List<byte[]> queryUdpDnsARecords(String domain, String dnsServer) {
        List<byte[]> results = new ArrayList<>();
        try (DatagramSocket socket = new DatagramSocket()) {
            socket.setSoTimeout(1500);
            ByteArrayOutputStream byteStream = new ByteArrayOutputStream(128);
            DataOutputStream out = new DataOutputStream(byteStream);
            out.writeShort(0x1234); // Transaction ID
            out.writeShort(0x0100); // Standard query, recursion desired
            out.writeShort(1);      // QDCOUNT
            out.writeShort(0);      // ANCOUNT
            out.writeShort(0);      // NSCOUNT
            out.writeShort(0);      // ARCOUNT
            for (String label : domain.split("\\.")) {
                byte[] labelBytes = label.getBytes(StandardCharsets.US_ASCII);
                out.writeByte(labelBytes.length);
                out.write(labelBytes);
            }
            out.writeByte(0);       // Kết thúc QNAME
            out.writeShort(1);      // QTYPE = A
            out.writeShort(1);      // QCLASS = IN

            byte[] queryBytes = byteStream.toByteArray();
            DatagramPacket requestPacket = new DatagramPacket(
                    queryBytes, queryBytes.length, new InetSocketAddress(dnsServer, 53));
            socket.send(requestPacket);

            byte[] responseBuffer = new byte[512];
            DatagramPacket responsePacket = new DatagramPacket(responseBuffer, responseBuffer.length);
            socket.receive(responsePacket);

            int length = responsePacket.getLength();
            if (length < 12) return results;
            int flags = ((responseBuffer[2] & 0xFF) << 8) | (responseBuffer[3] & 0xFF);
            if ((flags & 0x000F) != 0) return results; // RCODE != 0 (phản hồi lỗi)
            int qdCount = ((responseBuffer[4] & 0xFF) << 8) | (responseBuffer[5] & 0xFF);
            int anCount = ((responseBuffer[6] & 0xFF) << 8) | (responseBuffer[7] & 0xFF);

            int pos = 12;
            for (int q = 0; q < qdCount; q++) {
                pos = skipDnsName(responseBuffer, pos, length);
                if (pos < 0 || pos + 4 > length) return results;
                pos += 4;
            }
            for (int a = 0; a < anCount; a++) {
                pos = skipDnsName(responseBuffer, pos, length);
                if (pos < 0 || pos + 10 > length) break;
                int type = ((responseBuffer[pos] & 0xFF) << 8) | (responseBuffer[pos + 1] & 0xFF);
                int clazz = ((responseBuffer[pos + 2] & 0xFF) << 8) | (responseBuffer[pos + 3] & 0xFF);
                int rdLength = ((responseBuffer[pos + 8] & 0xFF) << 8) | (responseBuffer[pos + 9] & 0xFF);
                pos += 10;
                if (pos + rdLength > length) break;
                if (type == 1 && clazz == 1 && rdLength == 4) {
                    byte[] ipv4 = new byte[4];
                    System.arraycopy(responseBuffer, pos, ipv4, 0, 4);
                    results.add(ipv4);
                }
                pos += rdLength;
            }
        } catch (Exception ignored) {
        }
        return results;
    }

    // Bỏ qua phần tên miền (có xử lý nén pointer 0xC0) trong gói tin phản hồi DNS
    private int skipDnsName(byte[] buffer, int offset, int length) {
        int pos = offset;
        while (pos < length) {
            int b = buffer[pos] & 0xFF;
            if (b == 0) {
                return pos + 1;
            }
            if ((b & 0xC0) == 0xC0) {
                return (pos + 2 <= length) ? pos + 2 : -1;
            }
            pos += 1 + b;
        }
        return -1;
    }

    // Gọi DNS-over-HTTPS tới 1.1.1.1 và 8.8.8.8 bằng IP trực tiếp nên không phụ thuộc DNS hệ thống
    private List<byte[]> queryDohARecords(String domain) {
        List<byte[]> results = new ArrayList<>();
        String[] dohUrls = {
                "https://1.1.1.1/dns-query?name=" + domain + "&type=A",
                "https://8.8.8.8/resolve?name=" + domain + "&type=A"
        };
        HttpClient client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofMillis(2000))
                .build();
        for (String url : dohUrls) {
            try {
                HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                        .timeout(Duration.ofMillis(2500))
                        .header("Accept", "application/dns-json")
                        .GET()
                        .build();
                HttpResponse<InputStream> response = client.send(request, HttpResponse.BodyHandlers.ofInputStream());
                if (response.statusCode() == 200) {
                    String body = new String(response.body().readAllBytes(), StandardCharsets.UTF_8);
                    Matcher matcher = IPV4_PATTERN.matcher(body);
                    while (matcher.find()) {
                        byte[] ipv4 = parseIpv4Literal(matcher.group(1));
                        if (ipv4 != null) {
                            results.add(ipv4);
                        }
                    }
                    if (!results.isEmpty()) {
                        return results;
                    }
                }
            } catch (Exception ignored) {
            }
        }
        return results;
    }

    // Chuyển chuỗi IPv4 dạng a.b.c.d thành mảng 4 byte
    private byte[] parseIpv4Literal(String ip) {
        String[] parts = ip.split("\\.");
        if (parts.length != 4) return null;
        byte[] bytes = new byte[4];
        try {
            for (int i = 0; i < 4; i++) {
                int octet = Integer.parseInt(parts[i]);
                if (octet < 0 || octet > 255) return null;
                bytes[i] = (byte) octet;
            }
            return bytes;
        } catch (NumberFormatException exception) {
            return null;
        }
    }
}
