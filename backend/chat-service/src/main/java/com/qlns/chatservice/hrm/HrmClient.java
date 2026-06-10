package com.qlns.chatservice.hrm;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.StringJoiner;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;

@Component
public class HrmClient {
  private final HrmProperties props;
  private final WebClient web;

  public HrmClient(HrmProperties props) {
    this.props = props;
    this.web = WebClient.builder()
        .baseUrl(props.getBaseUrl())
        .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
        .build();
  }

  public Map myEmployee(String userId, String nhanVienId, String role) {
    return get("/self/employee", userId, nhanVienId, role);
  }

  public Map myPayroll(String userId, String nhanVienId, String role, Integer page, Integer size) {
    return get(
        withQuery(
            "/self/payroll",
            Map.of(
                "page", page == null ? 0 : page,
                "size", size == null ? 20 : size
            )
        ),
        userId,
        nhanVienId,
        role
    );
  }

  public Map myBusinessTrips(String userId, String nhanVienId, String role, Boolean status, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    if (status != null) q.put("status", status);
    return get(withQuery("/self/business-trips", q), userId, nhanVienId, role);
  }

  public Object lookup(String userId, String nhanVienId, String role, String type) {
    return getAny("/lookups/" + type, userId, nhanVienId, role);
  }

  public Map employeeDetail(String userId, String nhanVienId, String role, Integer employeeId) {
    return get("/employees/" + employeeId, userId, nhanVienId, role);
  }

  public Map employees(String userId, String nhanVienId, String role, String keyword, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (keyword != null && !keyword.isBlank()) q.put("keyword", keyword);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/employees", q), userId, nhanVienId, role);
  }

  public Map payroll(String userId, String nhanVienId, String role, String keyword, Integer employeeId, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (keyword != null && !keyword.isBlank()) q.put("keyword", keyword);
    if (employeeId != null) q.put("employeeId", employeeId);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/payroll", q), userId, nhanVienId, role);
  }

  public Map payrollDetail(String userId, String nhanVienId, String role, Integer payrollId) {
    return get("/payroll/" + payrollId, userId, nhanVienId, role);
  }

  public Map businessTrips(String userId, String nhanVienId, String role, String keyword, Integer employeeId, Boolean status, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (keyword != null && !keyword.isBlank()) q.put("keyword", keyword);
    if (employeeId != null) q.put("employeeId", employeeId);
    if (status != null) q.put("status", status);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/business-trips", q), userId, nhanVienId, role);
  }

  public Map contracts(String userId, String nhanVienId, String role, String keyword, Integer employeeId, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (keyword != null && !keyword.isBlank()) q.put("keyword", keyword);
    if (employeeId != null) q.put("employeeId", employeeId);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/contracts", q), userId, nhanVienId, role);
  }

  public Map workHistory(String userId, String nhanVienId, String role, String keyword, Integer employeeId, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (keyword != null && !keyword.isBlank()) q.put("keyword", keyword);
    if (employeeId != null) q.put("employeeId", employeeId);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/work-history", q), userId, nhanVienId, role);
  }

  public Map workTime(String userId, String nhanVienId, String role, Integer employeeId, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (employeeId != null) q.put("employeeId", employeeId);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/work-time", q), userId, nhanVienId, role);
  }

  public Map allowances(String userId, String nhanVienId, String role, String keyword, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (keyword != null && !keyword.isBlank()) q.put("keyword", keyword);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/allowances", q), userId, nhanVienId, role);
  }

  public Map deductions(String userId, String nhanVienId, String role, String keyword, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (keyword != null && !keyword.isBlank()) q.put("keyword", keyword);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/deductions", q), userId, nhanVienId, role);
  }

  public Map rewards(String userId, String nhanVienId, String role, String keyword, Integer page, Integer size) {
    Map<String, Object> q = new LinkedHashMap<>();
    if (keyword != null && !keyword.isBlank()) q.put("keyword", keyword);
    q.put("page", page == null ? 0 : page);
    q.put("size", size == null ? 20 : size);
    return get(withQuery("/rewards", q), userId, nhanVienId, role);
  }

  private Map get(String uri, String userId, String nhanVienId, String role) {
    return web.get()
        .uri(uri)
        .header("X-User-Id", userId)
        .header("X-NhanVien-Id", nhanVienId)
        .header("X-Role", role == null ? "" : role)
        .retrieve()
        .bodyToMono(Map.class)
        .timeout(Duration.ofSeconds(8))
        .onErrorReturn(Map.of("error", "HRM_UNAVAILABLE"))
        .block();
  }

  private Object getAny(String uri, String userId, String nhanVienId, String role) {
    return web.get()
        .uri(uri)
        .header("X-User-Id", userId)
        .header("X-NhanVien-Id", nhanVienId)
        .header("X-Role", role == null ? "" : role)
        .retrieve()
        .bodyToMono(Object.class)
        .timeout(Duration.ofSeconds(8))
        .onErrorReturn(Map.of("error", "HRM_UNAVAILABLE"))
        .block();
  }

  private static String withQuery(String path, Map<String, Object> query) {
    if (query == null || query.isEmpty()) return path;
    StringJoiner sj = new StringJoiner("&");
    for (Map.Entry<String, Object> e : query.entrySet()) {
      Object v = e.getValue();
      if (v == null) continue;
      String vs = String.valueOf(v);
      if (vs.isBlank()) continue;
      sj.add(e.getKey() + "=" + urlEncode(vs));
    }
    String qs = sj.toString();
    return qs.isEmpty() ? path : (path + "?" + qs);
  }

  // Keep it small and sufficient for our query params (no spaces-heavy payloads).
  private static String urlEncode(String v) {
    return java.net.URLEncoder.encode(Objects.toString(v, ""), java.nio.charset.StandardCharsets.UTF_8);
  }
}
