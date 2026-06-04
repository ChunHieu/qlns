package com.qlns.chatservice.chat;

import com.qlns.chatservice.hrm.HrmClient;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class HrmRuleAssistant {
  private final HrmClient hrm;

  public HrmRuleAssistant(HrmClient hrm) {
    this.hrm = hrm;
  }

  public String answer(String userMessage, String userId, Integer ownerNhanVienId, String role) {
    String raw = userMessage == null ? "" : userMessage.trim();
    String q = normalize(raw);

    if (isGreeting(q)) {
      return "ChÃƒÆ’Ã‚Â o bÃƒÂ¡Ã‚ÂºÃ‚Â¡n. TÃƒÆ’Ã‚Â´i cÃƒÆ’Ã‚Â³ thÃƒÂ¡Ã‚Â»Ã†â€™ hÃƒÂ¡Ã‚Â»Ã¢â‚¬â€ trÃƒÂ¡Ã‚Â»Ã‚Â£ tra cÃƒÂ¡Ã‚Â»Ã‚Â©u nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn, lÃƒâ€ Ã‚Â°Ãƒâ€ Ã‚Â¡ng, hÃƒÂ¡Ã‚Â»Ã‚Â£p Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng, lÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹ch cÃƒÆ’Ã‚Â´ng tÃƒÆ’Ã‚Â¡c vÃƒÆ’Ã‚Â  ngÃƒÆ’Ã‚Â y cÃƒÆ’Ã‚Â´ng. BÃƒÂ¡Ã‚ÂºÃ‚Â¡n cÃƒÂ¡Ã‚ÂºÃ‚Â§n xem gÃƒÆ’Ã‚Â¬?";
    }
    if (isThanks(q)) {
      return "KhÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â³ gÃƒÆ’Ã‚Â¬. NÃƒÂ¡Ã‚ÂºÃ‚Â¿u cÃƒÂ¡Ã‚ÂºÃ‚Â§n tra cÃƒÂ¡Ã‚Â»Ã‚Â©u chÃƒÆ’Ã‚Â­nh xÃƒÆ’Ã‚Â¡c hÃƒâ€ Ã‚Â¡n, hÃƒÆ’Ã‚Â£y nÃƒÆ’Ã‚Â³i rÃƒÆ’Ã‚Âµ thÃƒÆ’Ã‚Â¡ng/nÃƒâ€žÃ†â€™m hoÃƒÂ¡Ã‚ÂºÃ‚Â·c mÃƒÆ’Ã‚Â£ nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn.";
    }

    boolean selfOnly = isSelfOnly(role);
    boolean elevated = !selfOnly;

    Integer targetEmployeeId = parseEmployeeId(raw).orElse(null);
    List<Map<String, Object>> employeeCandidates = targetEmployeeId == null
        ? resolveEmployeeCandidatesByName(raw, userId, ownerNhanVienId, role)
        : List.of();
    if (targetEmployeeId == null && employeeCandidates.size() > 1) {
      return buildEmployeeDisambiguation(employeeCandidates);
    }
    Integer namedEmployeeId = employeeCandidates.size() == 1
        ? toInt(employeeCandidates.get(0).get("id"))
        : null;
    Integer requestedEmployeeId = targetEmployeeId != null ? targetEmployeeId : namedEmployeeId;
    if (selfOnly && requestedEmployeeId != null && !requestedEmployeeId.equals(ownerNhanVienId)) {
      return "TÃƒÆ’Ã‚Â i khoÃƒÂ¡Ã‚ÂºÃ‚Â£n hiÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡n tÃƒÂ¡Ã‚ÂºÃ‚Â¡i chÃƒÂ¡Ã‚Â»Ã¢â‚¬Â° Ãƒâ€žÃ¢â‚¬ËœÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã‚Â£c xem dÃƒÂ¡Ã‚Â»Ã‚Â¯ liÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡u cÃƒÂ¡Ã‚Â»Ã‚Â§a chÃƒÆ’Ã‚Â­nh mÃƒÆ’Ã‚Â¬nh. HÃƒÆ’Ã‚Â£y bÃƒÂ¡Ã‚Â»Ã‚Â phÃƒÂ¡Ã‚ÂºÃ‚Â§n nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn khÃƒÆ’Ã‚Â¡c hoÃƒÂ¡Ã‚ÂºÃ‚Â·c Ãƒâ€žÃ¢â‚¬ËœÃƒâ€žÃ†â€™ng nhÃƒÂ¡Ã‚ÂºÃ‚Â­p bÃƒÂ¡Ã‚ÂºÃ‚Â±ng tÃƒÆ’Ã‚Â i khoÃƒÂ¡Ã‚ÂºÃ‚Â£n quÃƒÂ¡Ã‚ÂºÃ‚Â£n trÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¹.";
    }

    Integer effectiveEmployeeId = requestedEmployeeId != null ? requestedEmployeeId : ownerNhanVienId;
    String employeeLabel = loadEmployeeLabel(userId, ownerNhanVienId, role, effectiveEmployeeId, selfOnly);

    Optional<YearMonth> ym = parseYearMonth(raw);
    Optional<Integer> year = parseYear(raw);

    if (elevated && (containsAny(q, "nhan vien theo phong", "theo phong ban", "nhan vien phong", "phong ban") || q.contains("phong "))) {
      Optional<Integer> deptId = resolveLookupId("phongban", raw, userId, ownerNhanVienId, role);
      if (deptId.isEmpty()) {
        deptId = resolveLookupIdByAnyMention("phongban", raw, userId, ownerNhanVienId, role);
      }
      if (deptId.isEmpty()) {
        return "HÃƒÆ’Ã‚Â£y ghi rÃƒÆ’Ã‚Âµ tÃƒÆ’Ã‚Âªn phÃƒÆ’Ã‚Â²ng ban. VÃƒÆ’Ã‚Â­ dÃƒÂ¡Ã‚Â»Ã‚Â¥: \"NhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn theo phÃƒÆ’Ã‚Â²ng ban PhÃƒÆ’Ã‚Â²ng IT\".";
      }
      Map empPage = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 100);
      List<Map<String, Object>> rows = extractContent(empPage);
      List<Map<String, Object>> filtered = new ArrayList<>();
      for (Map<String, Object> r : rows) {
        Object pb = r.get("phongBanId");
        if (pb != null && String.valueOf(pb).equals(String.valueOf(deptId.get()))) {
          filtered.add(r);
        }
      }
      String deptName = resolveLookupName("phongban", deptId.get(), userId, ownerNhanVienId, role).orElse("phÃƒÆ’Ã‚Â²ng ban #" + deptId.get());
      if (filtered.isEmpty()) {
        return "KhÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â³ nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn thuÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢c " + deptName + ".";
      }
      if (containsAny(q, "bao nhieu", "co may", "count")) {
        return "SÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœ nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn thuÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢c " + deptName + ": " + filtered.size() + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("NhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn thuÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢c ").append(deptName).append(":\n");
      int max = Math.min(filtered.size(), 50);
      for (int i = 0; i < max; i++) {
        Map<String, Object> e = filtered.get(i);
        sb.append("- #").append(String.valueOf(e.get("id"))).append(": ").append(String.valueOf(e.get("tenNv"))).append("\n");
      }
      if (filtered.size() > max) {
        sb.append("... (cÃƒÆ’Ã‚Â²n ").append(filtered.size() - max).append(" ngÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã‚Âi)\n");
      }
      return sb.toString().trim();
    }

    if (elevated && containsAny(q, "nhan vien theo chuc vu", "theo chuc vu", "chuc vu")) {
      Optional<Integer> posId = resolveLookupId("chucvu", raw, userId, ownerNhanVienId, role);
      if (posId.isEmpty()) {
        return "HÃƒÆ’Ã‚Â£y ghi rÃƒÆ’Ã‚Âµ tÃƒÆ’Ã‚Âªn chÃƒÂ¡Ã‚Â»Ã‚Â©c vÃƒÂ¡Ã‚Â»Ã‚Â¥. VÃƒÆ’Ã‚Â­ dÃƒÂ¡Ã‚Â»Ã‚Â¥: \"NhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn theo chÃƒÂ¡Ã‚Â»Ã‚Â©c vÃƒÂ¡Ã‚Â»Ã‚Â¥ KÃƒÂ¡Ã‚ÂºÃ‚Â¿ toÃƒÆ’Ã‚Â¡n\".";
      }
      Map empPage = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 100);
      List<Map<String, Object>> rows = extractContent(empPage);
      List<Map<String, Object>> filtered = new ArrayList<>();
      for (Map<String, Object> r : rows) {
        Object cv = r.get("chucVuId");
        if (cv != null && String.valueOf(cv).equals(String.valueOf(posId.get()))) {
          filtered.add(r);
        }
      }
      String posName = resolveLookupName("chucvu", posId.get(), userId, ownerNhanVienId, role).orElse("chÃƒÂ¡Ã‚Â»Ã‚Â©c vÃƒÂ¡Ã‚Â»Ã‚Â¥ #" + posId.get());
      if (filtered.isEmpty()) {
        return "KhÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â³ nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn thuÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢c " + posName + ".";
      }
      if (containsAny(q, "bao nhieu", "co may", "count")) {
        return "SÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœ nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn thuÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢c " + posName + ": " + filtered.size() + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("NhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn thuÃƒÂ¡Ã‚Â»Ã¢â€žÂ¢c ").append(posName).append(":\n");
      int max = Math.min(filtered.size(), 50);
      for (int i = 0; i < max; i++) {
        Map<String, Object> e = filtered.get(i);
        sb.append("- #").append(String.valueOf(e.get("id"))).append(": ").append(String.valueOf(e.get("tenNv"))).append("\n");
      }
      if (filtered.size() > max) {
        sb.append("... (cÃƒÆ’Ã‚Â²n ").append(filtered.size() - max).append(" ngÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã‚Âi)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "bao nhieu nhan vien", "co bao nhieu nhan vien", "tong nhan vien", "count employee")) {
      Map page = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 1);
      Object total = page == null ? null : page.get("totalElements");
      if (total == null) {
        return "ChÃƒâ€ Ã‚Â°a lÃƒÂ¡Ã‚ÂºÃ‚Â¥y Ãƒâ€žÃ¢â‚¬ËœÃƒâ€ Ã‚Â°ÃƒÂ¡Ã‚Â»Ã‚Â£c tÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢ng sÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœ nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn (HRM_UNAVAILABLE).";
      }
      return "TÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¢ng sÃƒÂ¡Ã‚Â»Ã¢â‚¬Ëœ nhÃƒÆ’Ã‚Â¢n viÃƒÆ’Ã‚Âªn hiÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡n cÃƒÆ’Ã‚Â³: " + total + ".";
    }

    if (elevated && containsAny(q, "quy luong", "tong quy luong", "tong luong thang", "tong thu nhap thang")) {
      if (ym.isEmpty()) {
        return "H?y n?i r? th?ng/nam. V? d?: \"Qu? luong th?ng 04/2026\".";
      }
      YearMonth target = ym.get();
      Map pPage = hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 500);
      List<Map<String, Object>> rows = filterPayroll(extractContent(pPage), Optional.of(target), Optional.empty());
      if (rows.isEmpty()) {
        return "Kh?ng c? d? li?u b?ng luong trong " + target.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      BigDecimal totalAmount = BigDecimal.ZERO;
      for (Map<String, Object> row : rows) {
        totalAmount = totalAmount.add(toMoneyDecimal(row.get("tongThuNhap")));
      }
      return "Qu? luong th?ng " + target.format(DateTimeFormatter.ofPattern("MM/yyyy"))
          + ": " + formatMoney(totalAmount) + " cho " + rows.size() + " b?ng luong.";
    }

    if (elevated && containsAny(q, "chua co bang luong", "chua tao bang luong", "nhan vien chua co luong")) {
      if (ym.isEmpty()) {
        return "H?y n?i r? th?ng/nam. V? d?: \"Nh?n vi?n chua c? b?ng luong th?ng 04/2026\".";
      }
      YearMonth target = ym.get();
      Map employeePage = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 500);
      List<Map<String, Object>> employees = extractContent(employeePage);
      Map payrollPage = hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 500);
      List<Map<String, Object>> payrollRows = filterPayroll(extractContent(payrollPage), Optional.of(target), Optional.empty());
      Set<Integer> employeeWithPayroll = new LinkedHashSet<>();
      for (Map<String, Object> row : payrollRows) {
        Integer employeeId = toInt(row.get("nhanVienId"));
        if (employeeId != null) {
          employeeWithPayroll.add(employeeId);
        }
      }
      List<Map<String, Object>> missing = new ArrayList<>();
      for (Map<String, Object> employee : employees) {
        Integer employeeId = toInt(employee.get("id"));
        if (employeeId != null && !employeeWithPayroll.contains(employeeId)) {
          missing.add(employee);
        }
      }
      if (missing.isEmpty()) {
        return "T?t c? nh?n vi?n hi?n c? d?u d? c? b?ng luong th?ng " + target.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Nh?n vi?n chua c? b?ng luong th?ng ")
          .append(target.format(DateTimeFormatter.ofPattern("MM/yyyy")))
          .append(":\n");
      int max = Math.min(missing.size(), 20);
      for (int i = 0; i < max; i++) {
        Map<String, Object> employee = missing.get(i);
        sb.append("- ").append(formatEmployeeLabel(employee, toInt(employee.get("id")))).append("\n");
      }
      if (missing.size() > max) {
        sb.append("... (c?n ").append(missing.size() - max).append(" ngu?i)\n");
      }
      return sb.toString().trim();
    }

    if (elevated && containsAny(q, "luong phong ban", "bang luong phong ban", "quy luong phong ban")) {
      if (ym.isEmpty()) {
        return "H?y n?i r? th?ng/nam. V? d?: \"B?ng luong ph?ng ban IT th?ng 04/2026\".";
      }
      Optional<Integer> deptId = resolveLookupId("phongban", raw, userId, ownerNhanVienId, role);
      if (deptId.isEmpty()) {
        deptId = resolveLookupIdByAnyMention("phongban", raw, userId, ownerNhanVienId, role);
      }
      if (deptId.isEmpty()) {
        return "H?y ghi r? t?n ph?ng ban. V? d?: \"B?ng luong ph?ng ban IT th?ng 04/2026\".";
      }
      YearMonth target = ym.get();
      String deptName = resolveLookupName("phongban", deptId.get(), userId, ownerNhanVienId, role).orElse("ph?ng ban #" + deptId.get());
      Set<Integer> employeeIds = resolveDepartmentEmployeeIdsForMonth(userId, ownerNhanVienId, role, deptId.get(), target);
      if (employeeIds.isEmpty()) {
        return "Kh?ng c? nh?n vi?n thu?c " + deptName + " trong " + target.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      Map payrollPage = hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 500);
      List<Map<String, Object>> payrollRows = filterPayroll(extractContent(payrollPage), Optional.of(target), Optional.empty());
      List<Map<String, Object>> filtered = new ArrayList<>();
      BigDecimal totalAmount = BigDecimal.ZERO;
      for (Map<String, Object> row : payrollRows) {
        Integer employeeId = toInt(row.get("nhanVienId"));
        if (employeeId != null && employeeIds.contains(employeeId)) {
          filtered.add(row);
          totalAmount = totalAmount.add(toMoneyDecimal(row.get("tongThuNhap")));
        }
      }
      if (filtered.isEmpty()) {
        return "Kh?ng c? b?ng luong n?o c?a " + deptName + " trong " + target.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      filtered.sort(Comparator.<Map<String, Object>, BigDecimal>comparing(r -> toMoneyDecimal(r.get("tongThuNhap"))).reversed());
      StringBuilder sb = new StringBuilder();
      sb.append("B?ng luong c?a ").append(deptName).append(" th?ng ")
          .append(target.format(DateTimeFormatter.ofPattern("MM/yyyy"))).append(":\n");
      sb.append("- T?ng qu? luong: ").append(formatMoney(totalAmount)).append("\n");
      sb.append("- S? b?ng luong: ").append(filtered.size()).append("\n");
      int max = Math.min(filtered.size(), 20);
      for (int i = 0; i < max; i++) {
        Map<String, Object> row = filtered.get(i);
        sb.append("- ")
            .append(loadEmployeeLabel(userId, ownerNhanVienId, role, toInt(row.get("nhanVienId")), false))
            .append(": ").append(formatMoney(row.get("tongThuNhap"))).append("\n");
      }
      if (filtered.size() > max) {
        sb.append("... (c?n ").append(filtered.size() - max).append(" d?ng)\n");
      }
      return sb.toString().trim();
    }

    if (elevated && containsAny(q, "top", "cao nhat", "luong cao nhat", "luong cao")) {
      int topN = parseTopN(raw).orElse(10);
      Optional<YearMonth> target = ym.isPresent() ? ym : parseYearMonthOrNow(raw);
      if (target.isEmpty()) {
        return "HÃƒÆ’Ã‚Â£y ghi rÃƒÆ’Ã‚Âµ thÃƒÆ’Ã‚Â¡ng/nÃƒâ€žÃ†â€™m. VÃƒÆ’Ã‚Â­ dÃƒÂ¡Ã‚Â»Ã‚Â¥: \"Top 10 lÃƒâ€ Ã‚Â°Ãƒâ€ Ã‚Â¡ng cao nhÃƒÂ¡Ã‚ÂºÃ‚Â¥t thÃƒÆ’Ã‚Â¡ng 04/2026\".";
      }
      YearMonth t = target.get();
      Map pPage = hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 100);
      List<Map<String, Object>> rows = extractContent(pPage);
      List<Map<String, Object>> filtered = new ArrayList<>();
      for (Map<String, Object> r : rows) {
        LocalDateTime dt = tryParseLocalDateTime(String.valueOf(r.get("ngayThanhToan"))).orElse(null);
        if (dt != null && YearMonth.from(dt).equals(t)) {
          filtered.add(r);
        }
      }
      if (filtered.isEmpty()) {
        return "KhÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â³ dÃƒÂ¡Ã‚Â»Ã‚Â¯ liÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡u lÃƒâ€ Ã‚Â°Ãƒâ€ Ã‚Â¡ng trong " + t.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      filtered.sort(Comparator.<Map<String, Object>, BigDecimal>comparing(r -> toMoneyDecimal(r.get("tongThuNhap"))).reversed());
      StringBuilder sb = new StringBuilder();
      sb.append("Top ").append(Math.min(topN, filtered.size())).append(" lÃƒâ€ Ã‚Â°Ãƒâ€ Ã‚Â¡ng cao nhÃƒÂ¡Ã‚ÂºÃ‚Â¥t thÃƒÆ’Ã‚Â¡ng ")
          .append(t.format(DateTimeFormatter.ofPattern("MM/yyyy"))).append(":\n");
      int max = Math.min(topN, filtered.size());
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = filtered.get(i);
        sb.append("- ").append(loadEmployeeLabel(userId, ownerNhanVienId, role, toInt(r.get("nhanVienId")), false)).append(": ").append(formatMoney(r.get("tongThuNhap"))).append("\n");
      }
      return sb.toString().trim();
    }

    if (elevated && containsAny(q, "sap het han", "het han", "expir") && containsAny(q, "hop dong", "contract")) {
      long days = parseDays(raw).orElse(60L);
      LocalDateTime now = LocalDateTime.now();
      LocalDateTime until = now.plusDays(days);
      Map cPage = hrm.contracts(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 100);
      List<Map<String, Object>> rows = extractContent(cPage);
      List<Map<String, Object>> filtered = new ArrayList<>();
      for (Map<String, Object> r : rows) {
        LocalDateTime end = tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(null);
        if (end != null && !end.isBefore(now) && !end.isAfter(until)) {
          filtered.add(r);
        }
      }
      if (filtered.isEmpty()) {
        return "KhÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â³ hÃƒÂ¡Ã‚Â»Ã‚Â£p Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng nÃƒÆ’Ã‚Â o sÃƒÂ¡Ã‚ÂºÃ‚Â¯p hÃƒÂ¡Ã‚ÂºÃ‚Â¿t hÃƒÂ¡Ã‚ÂºÃ‚Â¡n trong " + days + " ngÃƒÆ’Ã‚Â y tÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi.";
      }
      filtered.sort(Comparator.<Map<String, Object>, LocalDateTime>comparing(r -> tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(LocalDateTime.MAX)));
      StringBuilder sb = new StringBuilder();
      sb.append("HÃƒÂ¡Ã‚Â»Ã‚Â£p Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng sÃƒÂ¡Ã‚ÂºÃ‚Â¯p hÃƒÂ¡Ã‚ÂºÃ‚Â¿t hÃƒÂ¡Ã‚ÂºÃ‚Â¡n trong ").append(days).append(" ngÃƒÆ’Ã‚Â y tÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi:\n");
      int max = Math.min(filtered.size(), 30);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = filtered.get(i);
        LocalDateTime end = tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(null);
        long remain = end == null ? -1 : ChronoUnit.DAYS.between(LocalDate.now(), end.toLocalDate());
        sb.append("- ").append(String.valueOf(r.get("maHopDong")))
            .append(" | ").append(loadEmployeeLabel(userId, ownerNhanVienId, role, toInt(r.get("nhanVienId")), false))
            .append(" | hÃƒÂ¡Ã‚ÂºÃ‚Â¿t hÃƒÂ¡Ã‚ÂºÃ‚Â¡n ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))));
        if (remain >= 0) {
          sb.append(" (cÃƒÆ’Ã‚Â²n ").append(remain).append(" ngÃƒÆ’Ã‚Â y)");
        }
        sb.append("\n");
      }
      if (filtered.size() > max) {
        sb.append("... (cÃƒÆ’Ã‚Â²n ").append(filtered.size() - max).append(" hÃƒÂ¡Ã‚Â»Ã‚Â£p Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã¢â‚¬Å“ng)\n");
      }
      return sb.toString().trim();
    }

    if (elevated && containsAny(q, "chua hoan thanh", "unfinished") && containsAny(q, "cong tac", "lich cong tac", "trip")) {
      Map tPage = hrm.businessTrips(userId, String.valueOf(ownerNhanVienId), role, null, null, false, 0, 100);
      List<Map<String, Object>> rows = extractContent(tPage);
      rows = filterTrips(rows, ym, year);
      if (rows.isEmpty()) {
        return "KhÃƒÆ’Ã‚Â´ng cÃƒÆ’Ã‚Â³ chuyÃƒÂ¡Ã‚ÂºÃ‚Â¿n cÃƒÆ’Ã‚Â´ng tÃƒÆ’Ã‚Â¡c chÃƒâ€ Ã‚Â°a hoÃƒÆ’Ã‚Â n thÃƒÆ’Ã‚Â nh phÃƒÆ’Ã‚Â¹ hÃƒÂ¡Ã‚Â»Ã‚Â£p.";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Danh sÃƒÆ’Ã‚Â¡ch cÃƒÆ’Ã‚Â´ng tÃƒÆ’Ã‚Â¡c chÃƒâ€ Ã‚Â°a hoÃƒÆ’Ã‚Â n thÃƒÆ’Ã‚Â nh:\n");
      int max = Math.min(rows.size(), 30);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(String.valueOf(r.get("maCongTac")))
            .append(" | ").append(loadEmployeeLabel(userId, ownerNhanVienId, role, toInt(r.get("nhanVienId")), false))
            .append(" | ").append(shortDate(String.valueOf(r.get("ngayBatDau"))))
            .append(" -> ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))))
            .append(" | ").append(String.valueOf(r.get("diaDiem")))
            .append("\n");
      }
      if (rows.size() > max) {
        sb.append("... (cÃƒÆ’Ã‚Â²n ").append(rows.size() - max).append(" chuyÃƒÂ¡Ã‚ÂºÃ‚Â¿n)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "luong", "bang luong", "thu nhap", "payroll")) {
      boolean explicitAllMonths = containsAny(q, "tat ca", "toan bo", "all");
      boolean askForSpecificMonth = !explicitAllMonths
          && ym.isEmpty()
          && year.isEmpty()
          && containsAny(q, "chi tiet", "cu the", "detail");
      if (askForSpecificMonth) {
        return "H\u00e3y n\u00f3i r\u00f5 th\u00e1ng/n\u0103m c\u1ea7n xem. V\u00ed d\u1ee5: \"L\u01b0\u01a1ng th\u00e1ng 04/2026 c\u1ee7a " + employeeLabel + "\".";
      }
      Map payrollPage = selfOnly
          ? hrm.myPayroll(userId, String.valueOf(ownerNhanVienId), role, 0, 200)
          : hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(payrollPage);
      rows = filterPayroll(rows, ym, year);
      if (rows.isEmpty()) {
        String tf = ym.map(v -> v.format(DateTimeFormatter.ofPattern("MM/yyyy")))
            .orElse(year.map(String::valueOf).orElse("to\u00e0n b\u1ed9 th\u1eddi gian"));
        return "Kh\u00f4ng c\u00f3 d\u1eef li\u1ec7u l\u01b0\u01a1ng cho " + employeeLabel + " trong " + tf + ".";
      }
      rows.sort(Comparator.<Map<String, Object>, LocalDateTime>comparing(
          m -> tryParseLocalDateTime(String.valueOf(m.get("ngayThanhToan"))).orElse(LocalDateTime.MIN)
      ).reversed());

      if (ym.isPresent()) {
        Map<String, Object> first = rows.get(0);
        String monthLabel = ym.get().format(DateTimeFormatter.ofPattern("MM/yyyy"));
        Integer phuCapId = toInt(first.get("phuCapId"));
        Integer khenThuongId = toInt(first.get("khenThuongId"));
        Integer khoanTruId = toInt(first.get("khoanTruId"));
        BigDecimal phuCapTien = findAmountById(
            extractContent(hrm.allowances(userId, String.valueOf(ownerNhanVienId), role, null, 0, 500)),
            phuCapId,
            "soTienPhuCap"
        ).orElse(null);
        BigDecimal khenThuongTien = findAmountById(
            extractContent(hrm.rewards(userId, String.valueOf(ownerNhanVienId), role, null, 0, 500)),
            khenThuongId,
            "soTienKhenThuong"
        ).orElse(null);
        BigDecimal khoanTruTien = findAmountById(
            extractContent(hrm.deductions(userId, String.valueOf(ownerNhanVienId), role, null, 0, 500)),
            khoanTruId,
            "soTien"
        ).orElse(null);

        StringBuilder detail = new StringBuilder();
        detail.append("Chi ti\u1ebft l\u01b0\u01a1ng th\u00e1ng ").append(monthLabel).append(" c\u1ee7a ").append(employeeLabel).append(":\n");
        detail.append("- Ng\u00e0y thanh to\u00e1n: ").append(shortDate(String.valueOf(first.get("ngayThanhToan")))).append("\n");
        detail.append("- T\u1ed5ng thu nh\u1eadp: ").append(formatMoney(first.get("tongThuNhap"))).append("\n");
        detail.append("- Ph\u01b0\u01a1ng th\u1ee9c thanh to\u00e1n: ").append(String.valueOf(first.get("phuongThucThanhToan"))).append("\n");
        detail.append("- Ph\u1ee5 c\u1ea5p: ").append(formatPayrollItems(first, "PHU_CAP", nullableText(first.get("tenPhuCapId")), formatMoneyNullable(phuCapTien))).append("\n");
        detail.append("- Khen th\u01b0\u1edfng: ").append(formatPayrollItems(first, "KHEN_THUONG", nullableText(first.get("lyDoKhenThuongId")), formatMoneyNullable(khenThuongTien))).append("\n");
        detail.append("- Kho\u1ea3n tr\u1eeb: ").append(formatPayrollItems(first, "KHOAN_TRU", nullableText(first.get("tenKhoanTruId")), formatMoneyNullable(khoanTruTien)));
        return detail.toString().trim();
      }

      StringBuilder sb = new StringBuilder();
      if (explicitAllMonths) {
        sb.append("To\u00e0n b\u1ed9 b\u1ea3ng l\u01b0\u01a1ng c\u1ee7a ").append(employeeLabel).append(":\n");
      } else if (selfOnly && targetEmployeeId == null) {
        sb.append("B\u1ea3ng l\u01b0\u01a1ng g\u1ea7n \u0111\u00e2y c\u1ee7a b\u1ea1n (").append(employeeLabel).append("): \n");
      } else {
        sb.append("B\u1ea3ng l\u01b0\u01a1ng g\u1ea7n \u0111\u00e2y c\u1ee7a ").append(employeeLabel).append(":\n");
      }
      if (!explicitAllMonths && ym.isEmpty() && year.isEmpty()) {
        sb.append("- C\u00f3 ").append(rows.size()).append(" k\u1ef3 l\u01b0\u01a1ng. \u0110ang hi\u1ec3n th\u1ecb ")
            .append(Math.min(rows.size(), 12)).append(" k\u1ef3 g\u1ea7n nh\u1ea5t.\n");
        sb.append("- \u0110\u1ec3 xem chi ti\u1ebft m\u1ed9t th\u00e1ng, h\u00e3y h\u1ecfi r\u00f5 th\u00e1ng/n\u0103m. \u0110\u1ec3 xem h\u1ebft, h\u00e3y th\u00eam \"to\u00e0n b\u1ed9\" ho\u1eb7c \"t\u1ea5t c\u1ea3\".\n");
      }
      int max = explicitAllMonths ? rows.size() : Math.min(rows.size(), 12);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(shortDate(String.valueOf(r.get("ngayThanhToan"))))
            .append(": ").append(formatMoney(r.get("tongThuNhap")))
            .append(" (").append(String.valueOf(r.get("phuongThucThanhToan"))).append(")\n");
      }
      if (rows.size() > max) {
        sb.append("... (c\u00f2n ").append(rows.size() - max).append(" d\u00f2ng)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "ngay cong", "thoi gian lam viec", "work time")) {
      Map wtPage = hrm.workTime(userId, String.valueOf(ownerNhanVienId), role, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(wtPage);
      rows = filterWorkTime(rows, ym, year);
      if (rows.isEmpty()) {
        String tf = ym.map(v -> v.format(DateTimeFormatter.ofPattern("MM/yyyy")))
            .orElse(year.map(String::valueOf).orElse("to\u00e0n b\u1ed9 th\u1eddi gian"));
        return "Kh\u00f4ng c\u00f3 d\u1eef li\u1ec7u ng\u00e0y c\u00f4ng cho " + employeeLabel + " trong " + tf + ".";
      }
      rows.sort(Comparator.<Map<String, Object>, YearMonth>comparing(
          m -> tryParseYearMonth(String.valueOf(m.get("thangNam"))).orElse(YearMonth.of(1900, 1))
      ).reversed());
      StringBuilder sb = new StringBuilder();
      sb.append("Ng\u00e0y c\u00f4ng c\u1ee7a ").append(employeeLabel).append(":\n");
      int max = Math.min(rows.size(), 36);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(String.valueOf(r.get("thangNam")))
            .append(": c\u00f4ng g\u1ed1c ").append(valueOrZero(r.get("soNgayCongGoc")))
            .append(", ngh\u1ec9 ").append(valueOrZero(r.get("tongNgayNghiDaDuyet")))
            .append(", t\u0103ng ca ").append(valueOrZero(r.get("tongNgayTangCaDaDuyet")))
            .append(", c\u00f4ng th\u01b0\u1eddng ").append(valueOrZero(r.get("soNgayCongTinhLuong")))
            .append("\n");
      }
      if (rows.size() > max) {
        sb.append("... (c\u00f2n ").append(rows.size() - max).append(" d\u00f2ng)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "hop dong", "contract")) {
      Map cPage = hrm.contracts(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 200);
      List<Map<String, Object>> rows = extractContent(cPage);
      if (rows.isEmpty()) {
        return "Kh?ng c? d? li?u h?p d?ng cho " + employeeLabel + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("H?p d?ng c?a ").append(employeeLabel).append(":\n");
      int max = Math.min(rows.size(), 20);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        String code = String.valueOf(r.get("maHopDong"));
        LocalDateTime end = tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(null);
        boolean expired = end != null && end.isBefore(LocalDateTime.now());
        sb.append("- ").append(code)
            .append(" | ").append(shortDate(String.valueOf(r.get("ngayVaoLam"))))
            .append(" -> ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))))
            .append(expired ? " (Ãƒâ€žÃ¢â‚¬ËœÃƒÆ’Ã‚Â£ hÃƒÂ¡Ã‚ÂºÃ‚Â¿t hÃƒÂ¡Ã‚ÂºÃ‚Â¡n)" : "")
            .append("\n");
      }
      if (rows.size() > max) {
        sb.append("... (cÃƒÆ’Ã‚Â²n ").append(rows.size() - max).append(" dÃƒÆ’Ã‚Â²ng)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "qua trinh cong tac", "thang chuc", "work history")) {
      Map whPage = hrm.workHistory(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(whPage);
      if (rows.isEmpty()) {
        return "Kh?ng c? d? li?u qu? tr?nh c?ng t?c cho " + employeeLabel + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Qu? tr?nh c?ng t?c c?a ").append(employeeLabel).append(":\n");
      int max = Math.min(rows.size(), 30);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(shortDate(String.valueOf(r.get("tuNgay"))))
            .append(" -> ").append(r.get("denNgay") == null ? "hiÃƒÂ¡Ã‚Â»Ã¢â‚¬Â¡n tÃƒÂ¡Ã‚ÂºÃ‚Â¡i" : shortDate(String.valueOf(r.get("denNgay"))))
            .append(" | ChÃƒÂ¡Ã‚Â»Ã‚Â©c vÃƒÂ¡Ã‚Â»Ã‚Â¥ #").append(String.valueOf(r.get("chucVuId")))
            .append(" | PhÃƒÆ’Ã‚Â²ng ban #").append(String.valueOf(r.get("phongBanId")))
            .append(" | ").append(String.valueOf(r.get("diaDiem")))
            .append("\n");
      }
      if (rows.size() > max) {
        sb.append("... (cÃƒÆ’Ã‚Â²n ").append(rows.size() - max).append(" dÃƒÆ’Ã‚Â²ng)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "cong tac", "lich cong tac", "trip")) {
      Map tPage = selfOnly
          ? hrm.myBusinessTrips(userId, String.valueOf(ownerNhanVienId), role, null, 0, 200)
          : hrm.businessTrips(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, null, 0, 200);
      List<Map<String, Object>> rows = extractContent(tPage);
      rows = filterTrips(rows, ym, year);
      if (rows.isEmpty()) {
        return "Kh?ng c? l?ch c?ng t?c ph? h?p cho " + employeeLabel + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("L?ch c?ng t?c c?a ").append(employeeLabel).append(":\n");
      int max = Math.min(rows.size(), 20);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(String.valueOf(r.get("maCongTac")))
            .append(" | ").append(shortDate(String.valueOf(r.get("ngayBatDau"))))
            .append(" -> ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))))
            .append(" | ").append(Boolean.TRUE.equals(r.get("trangThai")) ? "Ãƒâ€žÃ‚ÂÃƒÆ’Ã‚Â£ hoÃƒÆ’Ã‚Â n thÃƒÆ’Ã‚Â nh" : "ChÃƒâ€ Ã‚Â°a hoÃƒÆ’Ã‚Â n thÃƒÆ’Ã‚Â nh")
            .append(" | ").append(String.valueOf(r.get("diaDiem")))
            .append("\n");
      }
      if (rows.size() > max) {
        sb.append("... (cÃƒÆ’Ã‚Â²n ").append(rows.size() - max).append(" dÃƒÆ’Ã‚Â²ng)\n");
      }
      return sb.toString().trim();
    }

    Map emp = selfOnly
        ? hrm.myEmployee(userId, String.valueOf(ownerNhanVienId), role)
        : hrm.employeeDetail(userId, String.valueOf(ownerNhanVienId), role, effectiveEmployeeId);
    if (emp == null || emp.get("id") == null) {
      return "Chua l?y du?c h? so nh?n vi?n (HRM_UNAVAILABLE).";
    }
    return "H? so nh?n vi?n: " + formatEmployeeLabel(emp, effectiveEmployeeId) + ".";
  }

  private String loadEmployeeLabel(
      String userId,
      Integer ownerNhanVienId,
      String role,
      Integer employeeId,
      boolean selfOnly
  ) {
    if (employeeId == null) {
      return "nhÃƒÂ¯Ã‚Â¿Ã‚Â½n viÃƒÂ¯Ã‚Â¿Ã‚Â½n khÃƒÂ¯Ã‚Â¿Ã‚Â½ng rÃƒÂ¯Ã‚Â¿Ã‚Â½";
    }
    Map employee = selfOnly
        ? hrm.myEmployee(userId, String.valueOf(ownerNhanVienId), role)
        : hrm.employeeDetail(userId, String.valueOf(ownerNhanVienId), role, employeeId);
    return formatEmployeeLabel(employee, employeeId);
  }

  private static String formatEmployeeLabel(Map employee, Integer fallbackId) {
    if (employee == null) {
      return "nhÃƒÂ¯Ã‚Â¿Ã‚Â½n viÃƒÂ¯Ã‚Â¿Ã‚Â½n #" + fallbackId;
    }
    Object id = employee.get("id");
    Object name = employee.get("tenNv");
    if (name == null || String.valueOf(name).trim().isEmpty()) {
      Object resolvedId = id == null ? fallbackId : id;
      return "nhÃƒÂ¯Ã‚Â¿Ã‚Â½n viÃƒÂ¯Ã‚Â¿Ã‚Â½n #" + String.valueOf(resolvedId);
    }
    Object resolvedId = id == null ? fallbackId : id;
    return String.valueOf(name).trim() + " (#" + String.valueOf(resolvedId) + ")";
  }
  private static List<Map<String, Object>> extractContent(Map page) {
    if (page == null) return List.of();
    Object content = page.get("content");
    if (!(content instanceof List)) return List.of();
    List<?> list = (List<?>) content;
    List<Map<String, Object>> out = new ArrayList<>();
    for (Object o : list) {
      if (o instanceof Map) out.add((Map<String, Object>) o);
    }
    return out;
  }

  private static List<Map<String, Object>> filterPayroll(List<Map<String, Object>> rows, Optional<YearMonth> ym, Optional<Integer> year) {
    if (ym.isEmpty() && year.isEmpty()) return rows;
    List<Map<String, Object>> out = new ArrayList<>();
    for (Map<String, Object> r : rows) {
      Object dtObj = r.get("ngayThanhToan");
      if (dtObj == null) continue;
      LocalDateTime dt = tryParseLocalDateTime(String.valueOf(dtObj)).orElse(null);
      if (dt == null) continue;
      boolean ok = ym.map(t -> YearMonth.from(dt).equals(t)).orElseGet(() -> year.map(y -> dt.getYear() == y).orElse(true));
      if (ok) out.add(r);
    }
    return out;
  }

  private static List<Map<String, Object>> filterWorkTime(List<Map<String, Object>> rows, Optional<YearMonth> ym, Optional<Integer> year) {
    if (ym.isEmpty() && year.isEmpty()) return rows;
    List<Map<String, Object>> out = new ArrayList<>();
    for (Map<String, Object> r : rows) {
      Object tn = r.get("thangNam");
      if (tn == null) continue;
      YearMonth rowYm = tryParseYearMonth(String.valueOf(tn)).orElse(null);
      if (rowYm == null) continue;
      boolean ok = ym.map(t -> rowYm.equals(t)).orElseGet(() -> year.map(y -> rowYm.getYear() == y).orElse(true));
      if (ok) out.add(r);
    }
    return out;
  }

  private static List<Map<String, Object>> filterTrips(List<Map<String, Object>> rows, Optional<YearMonth> ym, Optional<Integer> year) {
    if (ym.isEmpty() && year.isEmpty()) return rows;
    List<Map<String, Object>> out = new ArrayList<>();
    for (Map<String, Object> r : rows) {
      Object dtObj = r.get("ngayKetThuc");
      if (dtObj == null) dtObj = r.get("ngayBatDau");
      if (dtObj == null) continue;
      LocalDateTime dt = tryParseLocalDateTime(String.valueOf(dtObj)).orElse(null);
      if (dt == null) continue;
      boolean ok = ym.map(t -> YearMonth.from(dt).equals(t)).orElseGet(() -> year.map(y -> dt.getYear() == y).orElse(true));
      if (ok) out.add(r);
    }
    return out;
  }

  private static boolean isSelfOnly(String role) {
    if (role == null) return true;
    String r = role.trim().toUpperCase();
    if (r.isBlank()) return true;
    return r.equals("0") || r.equals("USER");
  }

  private static boolean containsAny(String normalizedLower, String... needles) {
    for (String n : needles) {
      if (normalizedLower.contains(n)) return true;
    }
    return false;
  }

  private static boolean isGreeting(String normalizedLower) {
    String q = normalizedLower == null ? "" : normalizedLower.trim();
    if (q.isBlank()) return false;
    return q.equals("hi")
        || q.equals("hello")
        || q.equals("alo")
        || q.equals("xin chao")
        || q.equals("chao")
        || q.equals("chao ban")
        || q.equals("hey");
  }

  private static boolean isThanks(String normalizedLower) {
    String q = normalizedLower == null ? "" : normalizedLower.trim();
    if (q.isBlank()) return false;
    return q.equals("cam on")
        || q.equals("thanks")
        || q.equals("thank you")
        || q.equals("tks");
  }

  private static String normalize(String s) {
    String t = s == null ? "" : s.toLowerCase();
    t = Normalizer.normalize(t, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    t = t.replace('\u0111', 'd');
    return t;
  }

  private static Optional<Integer> parseEmployeeId(String raw) {
    if (raw == null) return Optional.empty();
    Pattern p = Pattern.compile("(?i)(nhan\\s*vien|employee)\\s*#?\\s*(\\d+)|#(\\d+)");
    Matcher m = p.matcher(raw);
    if (!m.find()) return Optional.empty();
    String g2 = m.group(2);
    String g3 = m.group(3);
    String v = g2 != null ? g2 : g3;
    if (v == null) return Optional.empty();
    try {
      return Optional.of(Integer.parseInt(v));
    } catch (NumberFormatException e) {
      return Optional.empty();
    }
  }

  private static Optional<YearMonth> parseYearMonth(String raw) {
    if (raw == null) return Optional.empty();
    Matcher m = Pattern.compile("(?<!\\d)(\\d{1,2})\\s*/\\s*(\\d{4})(?!\\d)").matcher(raw);
    if (m.find()) {
      int mm = Integer.parseInt(m.group(1));
      int yy = Integer.parseInt(m.group(2));
      if (mm >= 1 && mm <= 12) return Optional.of(YearMonth.of(yy, mm));
    }
    Matcher m2 = Pattern.compile("(?i)thang\\s*(\\d{1,2})\\s*(?:nam)?\\s*(\\d{4})").matcher(normalize(raw));
    if (m2.find()) {
      int mm = Integer.parseInt(m2.group(1));
      int yy = Integer.parseInt(m2.group(2));
      if (mm >= 1 && mm <= 12) return Optional.of(YearMonth.of(yy, mm));
    }
    return Optional.empty();
  }

  private static Optional<Integer> parseYear(String raw) {
    if (raw == null) return Optional.empty();
    Matcher m = Pattern.compile("(?<!\\d)(20\\d{2})(?!\\d)").matcher(raw);
    if (m.find()) {
      try {
        return Optional.of(Integer.parseInt(m.group(1)));
      } catch (NumberFormatException ignore) {
      }
    }
    return Optional.empty();
  }

  private static Optional<Integer> parseTopN(String raw) {
    if (raw == null) return Optional.empty();
    Matcher m = Pattern.compile("(?i)top\\s*(\\d{1,3})").matcher(raw);
    if (m.find()) {
      try {
        int v = Integer.parseInt(m.group(1));
        if (v > 0 && v <= 100) return Optional.of(v);
      } catch (NumberFormatException ignore) {
      }
    }
    return Optional.empty();
  }

  private static Optional<Long> parseDays(String raw) {
    if (raw == null) return Optional.empty();
    Matcher m = Pattern.compile("(?i)(\\d{1,3})\\s*(ngay|days)").matcher(normalize(raw));
    if (m.find()) {
      try {
        long v = Long.parseLong(m.group(1));
        if (v > 0 && v <= 3650) return Optional.of(v);
      } catch (NumberFormatException ignore) {
      }
    }
    return Optional.empty();
  }

  private static Optional<YearMonth> parseYearMonthOrNow(String raw) {
    Optional<YearMonth> ym = parseYearMonth(raw);
    if (ym.isPresent()) return ym;
    String n = normalize(raw);
    if (n.contains("thang nay") || n.contains("thang hien tai") || n.contains("this month")) {
      return Optional.of(YearMonth.now());
    }
    return Optional.empty();
  }

  private Optional<Integer> resolveLookupId(String type, String raw, String userId, Integer ownerNhanVienId, String role) {
    String n = normalize(raw);
    String key = type.equals("phongban") ? "phong ban" : "chuc vu";
    int idx = n.indexOf(key);
    if (idx < 0) return Optional.empty();
    String tail = n.substring(idx + key.length()).trim();
    if (tail.isBlank()) return Optional.empty();

    Object lookup = hrm.lookup(userId, String.valueOf(ownerNhanVienId), role, type);
    if (!(lookup instanceof List)) return Optional.empty();
    List<?> rows = (List<?>) lookup;

    Integer bestId = null;
    int bestScore = 0;
    for (Object row : rows) {
      if (!(row instanceof Map)) continue;
      Object nameObj = ((Map<?, ?>) row).get("name");
      Object idObj = ((Map<?, ?>) row).get("id");
      if (nameObj == null || idObj == null) continue;
      String nameNorm = normalize(String.valueOf(nameObj));
      if (!nameNorm.contains(tail)) continue;
      int score = tail.length();
      if (score > bestScore) {
        bestScore = score;
        try {
          bestId = Integer.valueOf(String.valueOf(idObj));
        } catch (NumberFormatException ignore) {
        }
      }
    }
    return Optional.ofNullable(bestId);
  }

  private Optional<Integer> resolveEmployeeIdByName(String raw, String userId, Integer ownerNhanVienId, String role) {
    List<Map<String, Object>> candidates = resolveEmployeeCandidatesByName(raw, userId, ownerNhanVienId, role);
    if (candidates.size() != 1) return Optional.empty();
    return Optional.ofNullable(toInt(candidates.get(0).get("id")));
  }

  private List<Map<String, Object>> resolveEmployeeCandidatesByName(
      String raw,
      String userId,
      Integer ownerNhanVienId,
      String role
  ) {
    String n = normalize(raw);
    Object lookup = hrm.lookup(userId, String.valueOf(ownerNhanVienId), role, "nhanvien");
    if (!(lookup instanceof List)) return List.of();

    List<Map<String, Object>> exactMatches = collectEmployeeCandidatesByMention(n, (List<?>) lookup);
    if (!exactMatches.isEmpty()) {
      return exactMatches;
    }

    String tail = extractEmployeeNameCandidate(n);
    if (tail.isBlank()) return List.of();

    List<Map<String, Object>> fuzzyMatches = new ArrayList<>();
    int bestScore = 0;
    for (Object row : (List<?>) lookup) {
      if (!(row instanceof Map)) continue;
      Object nameObj = ((Map<?, ?>) row).get("name");
      Object idObj = ((Map<?, ?>) row).get("id");
      if (nameObj == null || idObj == null) continue;
      String nameNorm = normalize(String.valueOf(nameObj));
      if (nameNorm.isBlank()) continue;
      boolean matched = tail.contains(nameNorm) || nameNorm.contains(tail);
      if (!matched) continue;
      int score = Math.min(nameNorm.length(), tail.length());
      if (score < 4) continue;
      if (score > bestScore) {
        bestScore = score;
        fuzzyMatches.clear();
      }
      if (score == bestScore) {
        fuzzyMatches.add((Map<String, Object>) row);
      }
    }
    return fuzzyMatches;
  }

  private static String extractEmployeeNameCandidate(String normalizedRaw) {
    if (normalizedRaw == null) return "";
    String q = normalizedRaw.trim().replaceAll("\\s+", " ");
    if (q.isBlank()) return "";

    int idxNhanVien = q.indexOf("nhan vien");
    if (idxNhanVien >= 0) {
      String tail = q.substring(idxNhanVien + "nhan vien".length()).trim();
      return stripTrailingQuestionWords(tail);
    }

    int idxCua = q.lastIndexOf(" cua ");
    if (idxCua >= 0) {
      String tail = q.substring(idxCua + " cua ".length()).trim();
      return stripTrailingQuestionWords(tail);
    }

    return stripTrailingQuestionWords(q);
  }

  private static String stripTrailingQuestionWords(String s) {
    if (s == null) return "";
    String out = s.trim();
    out = out.replaceAll("^(cua|xem|cho toi xem|tra cuu|hoi|xem giup|xem ho|kiem tra|check)\\s+", "");
    out = out.replaceAll("\\b(luong|bang luong|thu nhap|ngay cong|hop dong|cong tac|lich cong tac|qua trinh cong tac)\\b", " ");
    out = out.replaceAll("\\b(cua|la|bao nhieu|bao nhieu\\?|la bao nhieu|o dau|khi nao|the nao|voi|trong|thang|nam)\\b", " ");
    out = out.replaceAll("\\b(thang\\s*\\d{1,2}\\s*/\\s*20\\d{2}|\\d{1,2}\\s*/\\s*20\\d{2}|nam\\s*20\\d{2}|20\\d{2})\\b", "");
    out = out.replaceAll("\\s+", " ").trim();
    return out.trim();
  }

  private Optional<Integer> resolveEmployeeIdByAnyMention(String normalizedMessage, List<?> lookupRows) {
    if (normalizedMessage == null || normalizedMessage.isBlank() || lookupRows == null) {
      return Optional.empty();
    }
    Integer bestId = null;
    int bestLen = 0;
    for (Object row : lookupRows) {
      if (!(row instanceof Map)) continue;
      Object nameObj = ((Map<?, ?>) row).get("name");
      Object idObj = ((Map<?, ?>) row).get("id");
      if (nameObj == null || idObj == null) continue;
      String nameNorm = normalize(String.valueOf(nameObj));
      if (nameNorm.isBlank() || nameNorm.length() < 4) continue;
      if (!normalizedMessage.contains(nameNorm)) continue;
      if (nameNorm.length() > bestLen) {
        bestLen = nameNorm.length();
        try {
          bestId = Integer.valueOf(String.valueOf(idObj));
        } catch (NumberFormatException ignore) {
        }
      }
    }
    return Optional.ofNullable(bestId);
  }

  private List<Map<String, Object>> collectEmployeeCandidatesByMention(String normalizedMessage, List<?> lookupRows) {
    if (normalizedMessage == null || normalizedMessage.isBlank() || lookupRows == null) {
      return List.of();
    }
    List<Map<String, Object>> matches = new ArrayList<>();
    int bestLen = 0;
    for (Object row : lookupRows) {
      if (!(row instanceof Map)) continue;
      Object nameObj = ((Map<?, ?>) row).get("name");
      if (nameObj == null) continue;
      String nameNorm = normalize(String.valueOf(nameObj));
      if (nameNorm.isBlank() || nameNorm.length() < 4) continue;
      if (!normalizedMessage.contains(nameNorm)) continue;
      if (nameNorm.length() > bestLen) {
        bestLen = nameNorm.length();
        matches.clear();
      }
      if (nameNorm.length() == bestLen) {
        matches.add((Map<String, Object>) row);
      }
    }
    return matches;
  }

  private String buildEmployeeDisambiguation(List<Map<String, Object>> candidates) {
    StringBuilder sb = new StringBuilder();
    sb.append("C? nhi?u nh?n vi?n ph? h?p. H?y n?i r? hon ho?c ch?n m?t ngu?i trong danh s?ch sau:\n");
    int max = Math.min(candidates.size(), 5);
    for (int i = 0; i < max; i++) {
      Map<String, Object> candidate = candidates.get(i);
      sb.append("- ").append(formatEmployeeLabel(candidate, toInt(candidate.get("id")))).append("\n");
    }
    if (candidates.size() > max) {
      sb.append("... (c?n ").append(candidates.size() - max).append(" ngu?i)\n");
    }
    sb.append("V? d?: \"Luong th?ng 04/2026 c?a Nguy?n Van A (#25)\".");
    return sb.toString().trim();
  }

  private Optional<Integer> resolveLookupIdByAnyMention(String type, String raw, String userId, Integer ownerNhanVienId, String role) {
    String n = normalize(raw);
    Object lookup = hrm.lookup(userId, String.valueOf(ownerNhanVienId), role, type);
    if (!(lookup instanceof List)) return Optional.empty();

    Integer bestId = null;
    int bestLen = 0;
    for (Object row : (List<?>) lookup) {
      if (!(row instanceof Map)) continue;
      Object nameObj = ((Map<?, ?>) row).get("name");
      Object idObj = ((Map<?, ?>) row).get("id");
      if (nameObj == null || idObj == null) continue;
      String nameNorm = normalize(String.valueOf(nameObj));
      if (nameNorm.isBlank()) continue;
      if (!n.contains(nameNorm)) continue;
      if (nameNorm.length() > bestLen) {
        bestLen = nameNorm.length();
        try {
          bestId = Integer.valueOf(String.valueOf(idObj));
        } catch (NumberFormatException ignore) {
        }
      }
    }
    return Optional.ofNullable(bestId);
  }

  private Optional<String> resolveLookupName(String type, Integer id, String userId, Integer ownerNhanVienId, String role) {
    Object lookup = hrm.lookup(userId, String.valueOf(ownerNhanVienId), role, type);
    if (!(lookup instanceof List)) return Optional.empty();
    for (Object row : (List<?>) lookup) {
      if (!(row instanceof Map)) continue;
      Object idObj = ((Map<?, ?>) row).get("id");
      if (idObj == null) continue;
      if (String.valueOf(idObj).equals(String.valueOf(id))) {
        Object nameObj = ((Map<?, ?>) row).get("name");
        return Optional.ofNullable(nameObj == null ? null : String.valueOf(nameObj));
      }
    }
    return Optional.empty();
  }

  private Set<Integer> resolveDepartmentEmployeeIdsForMonth(
      String userId,
      Integer ownerNhanVienId,
      String role,
      Integer departmentId,
      YearMonth target
  ) {
    Set<Integer> employeeIds = new LinkedHashSet<>();
    Map workHistoryPage = hrm.workHistory(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 500);
    List<Map<String, Object>> workHistoryRows = extractContent(workHistoryPage);
    for (Map<String, Object> row : workHistoryRows) {
      Integer rowDepartmentId = toInt(row.get("phongBanId"));
      Integer employeeId = toInt(row.get("nhanVienId"));
      if (employeeId == null || rowDepartmentId == null || !rowDepartmentId.equals(departmentId)) {
        continue;
      }
      if (coversMonth(row, target)) {
        employeeIds.add(employeeId);
      }
    }
    if (!employeeIds.isEmpty()) {
      return employeeIds;
    }

    Map employeePage = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 500);
    for (Map<String, Object> employee : extractContent(employeePage)) {
      Integer rowDepartmentId = toInt(employee.get("phongBanId"));
      Integer employeeId = toInt(employee.get("id"));
      if (employeeId != null && rowDepartmentId != null && rowDepartmentId.equals(departmentId)) {
        employeeIds.add(employeeId);
      }
    }
    return employeeIds;
  }

  private boolean coversMonth(Map<String, Object> row, YearMonth target) {
    LocalDateTime from = tryParseLocalDateTime(String.valueOf(row.get("tuNgay"))).orElse(null);
    LocalDateTime to = tryParseLocalDateTime(String.valueOf(row.get("denNgay"))).orElse(null);
    if (from == null) {
      return false;
    }
    LocalDate monthStart = target.atDay(1);
    LocalDate monthEnd = target.atEndOfMonth();
    LocalDate fromDate = from.toLocalDate();
    LocalDate toDate = to == null ? LocalDate.MAX : to.toLocalDate();
    return !fromDate.isAfter(monthEnd) && !toDate.isBefore(monthStart);
  }

  private static Optional<LocalDateTime> tryParseLocalDateTime(String s) {
    if (s == null) return Optional.empty();
    try {
      return Optional.of(LocalDateTime.parse(s));
    } catch (Exception ignore) {
    }
    try {
      return Optional.of(LocalDateTime.parse(s, DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));
    } catch (Exception ignore) {
    }
    return Optional.empty();
  }

  private static Optional<YearMonth> tryParseYearMonth(String thangNam) {
    if (thangNam == null) return Optional.empty();
    Matcher m = Pattern.compile("(?<!\\d)(\\d{1,2})\\s*/\\s*(\\d{4})(?!\\d)").matcher(thangNam.trim());
    if (!m.find()) return Optional.empty();
    int mm = Integer.parseInt(m.group(1));
    int yy = Integer.parseInt(m.group(2));
    if (mm < 1 || mm > 12) return Optional.empty();
    return Optional.of(YearMonth.of(yy, mm));
  }

  private static String shortDate(String s) {
    LocalDateTime dt = tryParseLocalDateTime(s).orElse(null);
    if (dt == null) return s == null ? "" : s;
    return dt.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
  }

  private static String formatMoney(Object v) {
    if (v == null) return "0 VND";
    try {
      BigDecimal bd = new BigDecimal(String.valueOf(v)).setScale(0, RoundingMode.HALF_UP);
      long amount = bd.longValue();
      NumberFormat nf = NumberFormat.getInstance(new Locale("vi", "VN"));
      nf.setGroupingUsed(true);
      return nf.format(amount) + " VND";
    } catch (Exception e) {
      return String.valueOf(v);
    }
  }

  private static BigDecimal toMoneyDecimal(Object v) {
    if (v == null) return BigDecimal.ZERO;
    try {
      return new BigDecimal(String.valueOf(v));
    } catch (Exception e) {
      return BigDecimal.ZERO;
    }
  }

  private static String nullableText(Object v) {
    if (v == null) return "KhÃƒÆ’Ã‚Â´ng rÃƒÆ’Ã‚Âµ";
    String s = String.valueOf(v).trim();
    return s.isEmpty() ? "KhÃƒÆ’Ã‚Â´ng rÃƒÆ’Ã‚Âµ" : s;
  }

  private static Integer toInt(Object v) {
    if (v == null) return null;
    try {
      return Integer.valueOf(String.valueOf(v));
    } catch (Exception e) {
      return null;
    }
  }

  private static Optional<BigDecimal> findAmountById(List<Map<String, Object>> rows, Integer id, String amountKey) {
    if (id == null || rows == null || amountKey == null) return Optional.empty();
    for (Map<String, Object> r : rows) {
      Integer rid = toInt(r.get("id"));
      if (rid == null || !rid.equals(id)) continue;
      Object amountObj = r.get(amountKey);
      if (amountObj == null) return Optional.empty();
      try {
        return Optional.of(new BigDecimal(String.valueOf(amountObj)));
      } catch (Exception e) {
        return Optional.empty();
      }
    }
    return Optional.empty();
  }

  private static String formatPayrollItems(Map<String, Object> payroll, String type, String fallbackName, String fallbackAmount) {
    Object rawItems = payroll == null ? null : payroll.get("items");
    if (!(rawItems instanceof List)) {
      return fallbackName + " - " + fallbackAmount;
    }
    List<?> items = (List<?>) rawItems;
    List<String> matched = new ArrayList<>();
    for (Object item : items) {
      if (!(item instanceof Map)) continue;
      Map<?, ?> row = (Map<?, ?>) item;
      Object loai = row.get("loai");
      if (loai == null || !type.equals(String.valueOf(loai))) continue;
      String tenMuc = row.get("tenMuc") == null ? "KhÃƒÆ’Ã‚Â´ng rÃƒÆ’Ã‚Âµ" : String.valueOf(row.get("tenMuc"));
      matched.add(tenMuc + " - " + formatMoney(row.get("soTien")));
    }
    if (matched.isEmpty()) {
      return fallbackName + " - " + fallbackAmount;
    }
    return String.join(", ", matched);
  }

  private static String formatMoneyNullable(BigDecimal v) {
    if (v == null) return "KhÃƒÆ’Ã‚Â´ng rÃƒÆ’Ã‚Âµ";
    return formatMoney(v);
  }

  private static String valueOrZero(Object v) {
    if (v == null) return "0";
    String s = String.valueOf(v).trim();
    return s.isEmpty() ? "0" : s;
  }
}

