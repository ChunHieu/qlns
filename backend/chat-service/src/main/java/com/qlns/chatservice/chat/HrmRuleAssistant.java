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
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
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
      return "Chao ban. Minh co the ho tro thong tin nhan vien, luong, hop dong, lich cong tac va ngay cong. Ban can tra cuu gi?";
    }
    if (isThanks(q)) {
      return "Khong co gi. Neu ban can, hay noi ro thang/nam hoac ma nhan vien de minh tra cuu nhanh hon.";
    }

    boolean selfOnly = isSelfOnly(role);
    boolean elevated = !selfOnly;

    Integer targetEmployeeId = parseEmployeeId(raw).orElse(null);
    if (selfOnly && targetEmployeeId != null && !targetEmployeeId.equals(ownerNhanVienId)) {
      return "Tai khoan hien tai chi xem duoc du lieu cua chinh minh. Hay bo phan nhan vien khac hoac dang nhap tai khoan quan tri.";
    }

    Integer effectiveEmployeeId = targetEmployeeId != null ? targetEmployeeId : ownerNhanVienId;
    if (elevated && targetEmployeeId == null) {
      Integer byName = resolveEmployeeIdByName(raw, userId, ownerNhanVienId, role).orElse(null);
      if (byName != null) effectiveEmployeeId = byName;
    }
    Optional<YearMonth> ym = parseYearMonth(raw);
    Optional<Integer> year = parseYear(raw);

    // 1) Admin: employees by department
    if (elevated && (containsAny(q, "nhan vien theo phong", "theo phong ban", "nhan vien phong", "phong ban") || q.contains("phong "))) {
      Optional<Integer> deptId = resolveLookupId("phongban", raw, userId, ownerNhanVienId, role);
      if (deptId.isEmpty()) {
        deptId = resolveLookupIdByAnyMention("phongban", raw, userId, ownerNhanVienId, role);
      }
      if (deptId.isEmpty()) {
        return "Hay ghi ro ten phong ban. Vi du: \"Nhan vien theo phong ban Phong IT\".";
      }
      Map empPage = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 100);
      List<Map<String, Object>> rows = extractContent(empPage);
      List<Map<String, Object>> filtered = new ArrayList<>();
      for (Map<String, Object> r : rows) {
        Object pb = r.get("phongBanId");
        if (pb != null && String.valueOf(pb).equals(String.valueOf(deptId.get()))) filtered.add(r);
      }
      String deptName = resolveLookupName("phongban", deptId.get(), userId, ownerNhanVienId, role).orElse("phong ban #" + deptId.get());
      if (filtered.isEmpty()) return "Khong co nhan vien thuoc " + deptName + ".";

      // Count question
      if (containsAny(q, "bao nhieu", "co may", "count")) {
        return "So nhan vien thuoc " + deptName + ": " + filtered.size() + ".";
      }

      StringBuilder sb = new StringBuilder();
      sb.append("Nhan vien thuoc ").append(deptName).append(":\n");
      int max = Math.min(filtered.size(), 50);
      for (int i = 0; i < max; i++) {
        Map<String, Object> e = filtered.get(i);
        sb.append("- #").append(String.valueOf(e.get("id"))).append(": ").append(String.valueOf(e.get("tenNv"))).append("\n");
      }
      if (filtered.size() > max) sb.append("... (con ").append(filtered.size() - max).append(" nguoi)\n");
      return sb.toString().trim();
    }

    // 2) Admin: employees by position
    if (elevated && containsAny(q, "nhan vien theo chuc vu", "theo chuc vu", "chuc vu")) {
      Optional<Integer> posId = resolveLookupId("chucvu", raw, userId, ownerNhanVienId, role);
      if (posId.isEmpty()) {
        return "Hay ghi ro ten chuc vu. Vi du: \"Nhan vien theo chuc vu Ke toan\".";
      }
      Map empPage = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 100);
      List<Map<String, Object>> rows = extractContent(empPage);
      List<Map<String, Object>> filtered = new ArrayList<>();
      for (Map<String, Object> r : rows) {
        Object cv = r.get("chucVuId");
        if (cv != null && String.valueOf(cv).equals(String.valueOf(posId.get()))) filtered.add(r);
      }
      String posName = resolveLookupName("chucvu", posId.get(), userId, ownerNhanVienId, role).orElse("chuc vu #" + posId.get());
      if (filtered.isEmpty()) return "Khong co nhan vien thuoc " + posName + ".";

      // Count question
      if (containsAny(q, "bao nhieu", "co may", "count")) {
        return "So nhan vien thuoc " + posName + ": " + filtered.size() + ".";
      }

      StringBuilder sb = new StringBuilder();
      sb.append("Nhan vien thuoc ").append(posName).append(":\n");
      int max = Math.min(filtered.size(), 50);
      for (int i = 0; i < max; i++) {
        Map<String, Object> e = filtered.get(i);
        sb.append("- #").append(String.valueOf(e.get("id"))).append(": ").append(String.valueOf(e.get("tenNv"))).append("\n");
      }
      if (filtered.size() > max) sb.append("... (con ").append(filtered.size() - max).append(" nguoi)\n");
      return sb.toString().trim();
    }

    // 0) Count employees (fallback: total)
    if (containsAny(q, "bao nhieu nhan vien", "co bao nhieu nhan vien", "tong nhan vien", "count employee")) {
      Map page = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 1);
      Object total = page == null ? null : page.get("totalElements");
      if (total == null) return "Chua lay duoc tong so nhan vien (HRM_UNAVAILABLE).";
      return "Tong so nhan vien hien co: " + total + ".";
    }

    // 3) Admin: top salary in month
    if (elevated && containsAny(q, "top", "cao nhat", "luong cao nhat", "luong cao")) {
      int topN = parseTopN(raw).orElse(10);
      Optional<YearMonth> target = ym.isPresent() ? ym : parseYearMonthOrNow(raw);
      if (target.isEmpty()) return "Hay ghi ro thang/nam. Vi du: \"Top 10 luong cao nhat thang 04/2026\".";
      YearMonth t = target.get();
      Map pPage = hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 100);
      List<Map<String, Object>> rows = extractContent(pPage);
      List<Map<String, Object>> filtered = new ArrayList<>();
      for (Map<String, Object> r : rows) {
        LocalDateTime dt = tryParseLocalDateTime(String.valueOf(r.get("ngayThanhToan"))).orElse(null);
        if (dt == null) continue;
        if (YearMonth.from(dt).equals(t)) filtered.add(r);
      }
      if (filtered.isEmpty()) return "Khong co du lieu luong trong " + t.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      filtered.sort(Comparator.<Map<String, Object>, BigDecimal>comparing(r -> toMoneyDecimal(r.get("tongThuNhap"))).reversed());
      StringBuilder sb = new StringBuilder();
      sb.append("Top ").append(Math.min(topN, filtered.size())).append(" luong cao nhat thang ")
          .append(t.format(DateTimeFormatter.ofPattern("MM/yyyy"))).append(":\n");
      int max = Math.min(topN, filtered.size());
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = filtered.get(i);
        sb.append("- NV #").append(String.valueOf(r.get("nhanVienId"))).append(": ").append(formatMoney(r.get("tongThuNhap"))).append("\n");
      }
      return sb.toString().trim();
    }

    // 4) Admin: contracts expiring soon (default 60 days)
    if (elevated && containsAny(q, "sap het han", "het han", "expir") && containsAny(q, "hop dong", "contract")) {
      long days = parseDays(raw).orElse(60L);
      LocalDateTime now = LocalDateTime.now();
      LocalDateTime until = now.plusDays(days);
      Map cPage = hrm.contracts(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 100);
      List<Map<String, Object>> rows = extractContent(cPage);
      List<Map<String, Object>> filtered = new ArrayList<>();
      for (Map<String, Object> r : rows) {
        LocalDateTime end = tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(null);
        if (end == null) continue;
        if (!end.isBefore(now) && !end.isAfter(until)) filtered.add(r);
      }
      if (filtered.isEmpty()) return "Khong co hop dong nao sap het han trong " + days + " ngay toi.";
      filtered.sort(Comparator.<Map<String, Object>, LocalDateTime>comparing(r -> tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(LocalDateTime.MAX)));
      StringBuilder sb = new StringBuilder();
      sb.append("Hop dong sap het han trong ").append(days).append(" ngay toi:\n");
      int max = Math.min(filtered.size(), 30);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = filtered.get(i);
        LocalDateTime end = tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(null);
        long remain = end == null ? -1 : ChronoUnit.DAYS.between(LocalDate.now(), end.toLocalDate());
        sb.append("- ").append(String.valueOf(r.get("maHopDong")))
            .append(" | NV #").append(String.valueOf(r.get("nhanVienId")))
            .append(" | het han ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))));
        if (remain >= 0) sb.append(" (con ").append(remain).append(" ngay)");
        sb.append("\n");
      }
      if (filtered.size() > max) sb.append("... (con ").append(filtered.size() - max).append(" hop dong)\n");
      return sb.toString().trim();
    }

    // 5) Admin: unfinished business trips (status=false)
    if (elevated && containsAny(q, "chua hoan thanh", "unfinished") && containsAny(q, "cong tac", "lich cong tac", "trip")) {
      Map tPage = hrm.businessTrips(userId, String.valueOf(ownerNhanVienId), role, null, null, false, 0, 100);
      List<Map<String, Object>> rows = extractContent(tPage);
      rows = filterTrips(rows, ym, year);
      if (rows.isEmpty()) return "Khong co chuyen cong tac chua hoan thanh phu hop.";
      StringBuilder sb = new StringBuilder();
      sb.append("Danh sach cong tac chua hoan thanh:\n");
      int max = Math.min(rows.size(), 30);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(String.valueOf(r.get("maCongTac")))
            .append(" | NV #").append(String.valueOf(r.get("nhanVienId")))
            .append(" | ").append(shortDate(String.valueOf(r.get("ngayBatDau"))))
            .append(" -> ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))))
            .append(" | ").append(String.valueOf(r.get("diaDiem")))
            .append("\n");
      }
      if (rows.size() > max) sb.append("... (con ").append(rows.size() - max).append(" chuyen)\n");
      return sb.toString().trim();
    }

    // Existing basics: payroll, worktime, contracts, work history, trips, profile
    if (containsAny(q, "luong", "bang luong", "thu nhap", "payroll")) {
      Map payrollPage = selfOnly
          ? hrm.myPayroll(userId, String.valueOf(ownerNhanVienId), role, 0, 200)
          : hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(payrollPage);
      rows = filterPayroll(rows, ym, year);
      if (rows.isEmpty()) {
        String tf = ym.map(v -> v.format(DateTimeFormatter.ofPattern("MM/yyyy")))
            .orElse(year.map(String::valueOf).orElse("toan bo thoi gian"));
        return "Khong co du lieu luong cho nhan vien #" + effectiveEmployeeId + " trong " + tf + ".";
      }
      rows.sort(Comparator.<Map<String, Object>, LocalDateTime>comparing(
          m -> tryParseLocalDateTime(String.valueOf(m.get("ngayThanhToan"))).orElse(LocalDateTime.MIN)
      ).reversed());

      // If user asks a specific month (MM/YYYY), return full detail for that month.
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
        detail.append("Chi tiet luong thang ").append(monthLabel).append(" cua nhan vien #").append(effectiveEmployeeId).append(":\n");
        detail.append("- Ngay thanh toan: ").append(shortDate(String.valueOf(first.get("ngayThanhToan")))).append("\n");
        detail.append("- Tong thu nhap: ").append(formatMoney(first.get("tongThuNhap"))).append("\n");
        detail.append("- Phuong thuc thanh toan: ").append(String.valueOf(first.get("phuongThucThanhToan"))).append("\n");
        detail.append("- Phu cap: ").append(nullableText(first.get("tenPhuCapId"))).append(" - ").append(formatMoneyNullable(phuCapTien)).append("\n");
        detail.append("- Khen thuong: ").append(nullableText(first.get("lyDoKhenThuongId"))).append(" - ").append(formatMoneyNullable(khenThuongTien)).append("\n");
        detail.append("- Khoan tru: ").append(nullableText(first.get("tenKhoanTruId"))).append(" - ").append(formatMoneyNullable(khoanTruTien));
        return detail.toString().trim();
      }

      StringBuilder sb = new StringBuilder();
      if (selfOnly && targetEmployeeId == null) sb.append("Bang luong cua ban:\n");
      else sb.append("Bang luong nhan vien #").append(effectiveEmployeeId).append(":\n");
      int max = Math.min(rows.size(), 24);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        String date = shortDate(String.valueOf(r.get("ngayThanhToan")));
        String total = formatMoney(r.get("tongThuNhap"));
        String method = String.valueOf(r.get("phuongThucThanhToan"));
        sb.append("- ").append(date).append(": ").append(total).append(" (").append(method).append(")\n");
      }
      if (rows.size() > max) sb.append("... (con ").append(rows.size() - max).append(" dong)\n");
      return sb.toString().trim();
    }

    if (containsAny(q, "ngay cong", "thoi gian lam viec", "work time")) {
      Map wtPage = hrm.workTime(userId, String.valueOf(ownerNhanVienId), role, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(wtPage);
      rows = filterWorkTime(rows, ym, year);
      if (rows.isEmpty()) {
        String tf = ym.map(v -> v.format(DateTimeFormatter.ofPattern("MM/yyyy")))
            .orElse(year.map(String::valueOf).orElse("toan bo thoi gian"));
        return "Khong co du lieu ngay cong cho nhan vien #" + effectiveEmployeeId + " trong " + tf + ".";
      }
      rows.sort(Comparator.<Map<String, Object>, YearMonth>comparing(
          m -> tryParseYearMonth(String.valueOf(m.get("thangNam"))).orElse(YearMonth.of(1900, 1))
      ).reversed());
      StringBuilder sb = new StringBuilder();
      sb.append("Ngay cong nhan vien #").append(effectiveEmployeeId).append(":\n");
      int max = Math.min(rows.size(), 36);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(String.valueOf(r.get("thangNam"))).append(": ").append(String.valueOf(r.get("soNgayCong"))).append(" ngay\n");
      }
      if (rows.size() > max) sb.append("... (con ").append(rows.size() - max).append(" dong)\n");
      return sb.toString().trim();
    }

    if (containsAny(q, "hop dong", "contract")) {
      Map cPage = hrm.contracts(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 200);
      List<Map<String, Object>> rows = extractContent(cPage);
      if (rows.isEmpty()) return "Khong co du lieu hop dong cho nhan vien #" + effectiveEmployeeId + ".";
      StringBuilder sb = new StringBuilder();
      sb.append("Hop dong nhan vien #").append(effectiveEmployeeId).append(":\n");
      int max = Math.min(rows.size(), 20);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        String code = String.valueOf(r.get("maHopDong"));
        LocalDateTime end = tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(null);
        boolean expired = end != null && end.isBefore(LocalDateTime.now());
        sb.append("- ").append(code)
            .append(" | ").append(shortDate(String.valueOf(r.get("ngayVaoLam"))))
            .append(" -> ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))))
            .append(expired ? " (da het han)" : "")
            .append("\n");
      }
      if (rows.size() > max) sb.append("... (con ").append(rows.size() - max).append(" dong)\n");
      return sb.toString().trim();
    }

    if (containsAny(q, "qua trinh cong tac", "thang chuc", "work history")) {
      Map whPage = hrm.workHistory(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(whPage);
      if (rows.isEmpty()) return "Khong co du lieu qua trinh cong tac cho nhan vien #" + effectiveEmployeeId + ".";
      StringBuilder sb = new StringBuilder();
      sb.append("Qua trinh cong tac nhan vien #").append(effectiveEmployeeId).append(":\n");
      int max = Math.min(rows.size(), 30);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(shortDate(String.valueOf(r.get("tuNgay"))))
            .append(" -> ").append(r.get("denNgay") == null ? "hien tai" : shortDate(String.valueOf(r.get("denNgay"))))
            .append(" | Chuc vu #").append(String.valueOf(r.get("chucVuId")))
            .append(" | Phong ban #").append(String.valueOf(r.get("phongBanId")))
            .append(" | ").append(String.valueOf(r.get("diaDiem")))
            .append("\n");
      }
      if (rows.size() > max) sb.append("... (con ").append(rows.size() - max).append(" dong)\n");
      return sb.toString().trim();
    }

    if (containsAny(q, "cong tac", "lich cong tac", "trip")) {
      Map tPage = selfOnly
          ? hrm.myBusinessTrips(userId, String.valueOf(ownerNhanVienId), role, null, 0, 200)
          : hrm.businessTrips(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, null, 0, 200);
      List<Map<String, Object>> rows = extractContent(tPage);
      rows = filterTrips(rows, ym, year);
      if (rows.isEmpty()) return "Khong co lich cong tac phu hop cho nhan vien #" + effectiveEmployeeId + ".";
      StringBuilder sb = new StringBuilder();
      sb.append("Lich cong tac nhan vien #").append(effectiveEmployeeId).append(":\n");
      int max = Math.min(rows.size(), 20);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = rows.get(i);
        sb.append("- ").append(String.valueOf(r.get("maCongTac")))
            .append(" | ").append(shortDate(String.valueOf(r.get("ngayBatDau"))))
            .append(" -> ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))))
            .append(" | ").append(Boolean.TRUE.equals(r.get("trangThai")) ? "Da hoan thanh" : "Chua hoan thanh")
            .append(" | ").append(String.valueOf(r.get("diaDiem")))
            .append("\n");
      }
      if (rows.size() > max) sb.append("... (con ").append(rows.size() - max).append(" dong)\n");
      return sb.toString().trim();
    }

    Map emp = selfOnly
        ? hrm.myEmployee(userId, String.valueOf(ownerNhanVienId), role)
        : hrm.employeeDetail(userId, String.valueOf(ownerNhanVienId), role, effectiveEmployeeId);
    if (emp == null || emp.get("id") == null) return "Chua lay duoc ho so nhan vien (HRM_UNAVAILABLE).";
    return "Ho so nhan vien #" + String.valueOf(emp.get("id")) + ": " + String.valueOf(emp.get("tenNv")) + ".";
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
    t = t.replace('đ', 'd');
    return t;
  }

  private static Optional<Integer> parseEmployeeId(String raw) {
    if (raw == null) return Optional.empty();
    Pattern p = Pattern.compile("(?i)(nhan\\s*vien|nhân\\s*viên|employee)\\s*#?\\s*(\\d+)|#(\\d+)");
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
    Matcher m2 = Pattern.compile("(?i)thang\\s*(\\d{1,2})\\s*(?:nam|năm)\\s*(\\d{4})").matcher(normalize(raw));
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
    Matcher m = Pattern.compile("(?i)(\\d{1,3})\\s*(ngay|ngày|days)").matcher(raw);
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
    String n = normalize(raw);
    String tail = extractEmployeeNameCandidate(n);
    if (tail.isBlank()) return Optional.empty();

    Object lookup = hrm.lookup(userId, String.valueOf(ownerNhanVienId), role, "nhanvien");
    if (!(lookup instanceof List)) return Optional.empty();

    Integer bestId = null;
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
        try {
          bestId = Integer.valueOf(String.valueOf(idObj));
        } catch (NumberFormatException ignore) {
        }
      }
    }
    return Optional.ofNullable(bestId);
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
    out = out.replaceAll("^(cua|của)\\s+", "");
    out = out.replaceAll("\\b(la|là|bao nhieu|bao nhiêu|bao nhieu\\?|bao nhiêu\\?|la bao nhieu|là bao nhiêu|o dau|ở đâu|khi nao|khi nào).*$", "");
    out = out.replaceAll("\\b(thang\\s*\\d{1,2}\\s*/\\s*20\\d{2}|\\d{1,2}\\s*/\\s*20\\d{2}|nam\\s*20\\d{2}|20\\d{2})\\b", "");
    out = out.replaceAll("\\s+", " ").trim();
    return out.trim();
  }

  private Optional<Integer> resolveLookupIdByAnyMention(String type, String raw, String userId, Integer ownerNhanVienId, String role) {
    // Match the longest lookup "name" that appears anywhere in the message.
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
    if (v == null) return "0 đ";
    try {
      BigDecimal bd = new BigDecimal(String.valueOf(v)).setScale(0, RoundingMode.HALF_UP);
      long amount = bd.longValue();
      NumberFormat nf = NumberFormat.getInstance(new Locale("vi", "VN"));
      nf.setGroupingUsed(true);
      return nf.format(amount) + " đ";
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
    if (v == null) return "Khong ro";
    String s = String.valueOf(v).trim();
    return s.isEmpty() ? "Khong ro" : s;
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

  private static String formatMoneyNullable(BigDecimal v) {
    if (v == null) return "Khong ro";
    return formatMoney(v);
  }
}
