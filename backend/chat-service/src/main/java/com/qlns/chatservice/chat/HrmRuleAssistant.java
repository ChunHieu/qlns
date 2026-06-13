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
      return "Chao ban. Toi co the ho tro tra cuu nhan vien, luong, hop dong, lich cong tac va ngay cong. Ban can xem gi?";
    }
    if (isThanks(q)) {
      return "Khong co gi. Neu can tra cuu chinh xac hon, hay noi ro thang/nam hoac ma nhan vien.";
    }

    boolean selfOnly = isSelfOnly(role);
    boolean elevated = !selfOnly;

    if (selfOnly && (isEmployeeAggregateQuery(q) || isOrganizationAggregateQuery(q))) {
      return selfOnlyAggregateMessage();
    }

    Integer targetEmployeeId = parseEmployeeId(raw).orElse(null);
    List<Map<String, Object>> employeeCandidates = targetEmployeeId == null
        ? resolveEmployeeCandidatesByName(raw, userId, ownerNhanVienId, role)
        : List.of();
    if (selfOnly && targetEmployeeId != null && !targetEmployeeId.equals(ownerNhanVienId)) {
      return selfOnlyEmployeeMessage();
    }
    if (selfOnly && employeeCandidates.size() > 1) {
      List<Map<String, Object>> ownMatches = new ArrayList<>();
      for (Map<String, Object> candidate : employeeCandidates) {
        if (ownerNhanVienId.equals(toInt(candidate.get("id")))) {
          ownMatches.add(candidate);
        }
      }
      employeeCandidates = ownMatches;
      if (employeeCandidates.isEmpty()) {
        return selfOnlyEmployeeMessage();
      }
    }
    if (selfOnly && employeeCandidates.size() == 1 && !ownerNhanVienId.equals(toInt(employeeCandidates.get(0).get("id")))) {
      return selfOnlyEmployeeMessage();
    }
    if (targetEmployeeId == null && employeeCandidates.size() > 1) {
      return buildEmployeeDisambiguation(employeeCandidates);
    }
    Integer namedEmployeeId = employeeCandidates.size() == 1
        ? toInt(employeeCandidates.get(0).get("id"))
        : null;
    Integer requestedEmployeeId = targetEmployeeId != null ? targetEmployeeId : namedEmployeeId;
    if (selfOnly && requestedEmployeeId != null && !requestedEmployeeId.equals(ownerNhanVienId)) {
      return selfOnlyEmployeeMessage();
    }

    Integer effectiveEmployeeId = requestedEmployeeId != null ? requestedEmployeeId : ownerNhanVienId;
    String employeeLabel = loadEmployeeLabel(userId, ownerNhanVienId, role, effectiveEmployeeId, selfOnly);

    Optional<YearMonth> ym = parseYearMonth(raw);
    Optional<Integer> year = parseYear(raw);

    boolean employeeOrganizationQuery = containsAny(
        q,
        "thuoc phong nao",
        "phong ban nao",
        "chuc vu gi",
        "giu chuc vu gi",
        "lam vi tri gi"
    );
    boolean hasEmployeeTarget = requestedEmployeeId != null || selfOnly || containsAny(q, "toi", "cua toi");
    if (employeeOrganizationQuery && hasEmployeeTarget) {
      Map employee = selfOnly
          ? hrm.myEmployee(userId, String.valueOf(ownerNhanVienId), role)
          : hrm.employeeDetail(userId, String.valueOf(ownerNhanVienId), role, effectiveEmployeeId);
      if (employee == null || employee.get("id") == null) {
        return "Không tìm thấy nhân viên cần tra cứu.";
      }
      Integer departmentId = toInt(employee.get("phongBanId"));
      Integer positionId = toInt(employee.get("chucVuId"));
      String departmentName = departmentId == null
          ? "chưa có thông tin"
          : resolveLookupName("phongban", departmentId, userId, ownerNhanVienId, role).orElse("phòng ban #" + departmentId);
      String positionName = positionId == null
          ? "chưa có thông tin"
          : resolveLookupName("chucvu", positionId, userId, ownerNhanVienId, role).orElse("chức vụ #" + positionId);
      String name = cleanDataText(String.valueOf(employee.get("tenNv")));
      return name + " (#" + employee.get("id") + ") thuộc " + departmentName
          + " và giữ chức vụ " + positionName + ".";
    }

    boolean organizationPersonQuery = containsAny(
        q,
        "ai la",
        "la ai",
        "ai lam",
        "nguoi nao",
        "giu chuc vu",
        "phu trach",
        "quan ly phong",
        "co ai lam"
    );
    if (elevated && organizationPersonQuery) {
      Optional<Integer> deptId = resolveLookupId("phongban", raw, userId, ownerNhanVienId, role);
      if (deptId.isEmpty()) {
        deptId = resolveLookupIdByAnyMention("phongban", raw, userId, ownerNhanVienId, role);
      }
      Optional<Integer> positionId = resolveLookupIdByAnyMention("chucvu", raw, userId, ownerNhanVienId, role);
      if (positionId.isEmpty() && containsAny(q, "quan ly phong", "phu trach phong")) {
        positionId = resolveLookupIdByAnyMention("chucvu", "Trưởng phòng", userId, ownerNhanVienId, role);
      }
      if (positionId.isEmpty()) {
        return "Hãy ghi rõ chức vụ cần tìm. Ví dụ: \"Ai là Giám đốc?\" hoặc \"Phòng Kế toán ai là Trưởng phòng?\".";
      }

      Map empPage = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 100);
      List<Map<String, Object>> matches = new ArrayList<>();
      for (Map<String, Object> employee : extractContent(empPage)) {
        Integer employeeDepartmentId = toInt(employee.get("phongBanId"));
        Integer employeePositionId = toInt(employee.get("chucVuId"));
        boolean departmentMatches = deptId.isEmpty() || deptId.get().equals(employeeDepartmentId);
        if (departmentMatches && positionId.get().equals(employeePositionId)) {
          matches.add(employee);
        }
      }

      String positionName = resolveLookupName("chucvu", positionId.get(), userId, ownerNhanVienId, role)
          .orElse("chức vụ #" + positionId.get());
      String departmentSuffix = "";
      if (deptId.isPresent()) {
        departmentSuffix = " tại " + resolveLookupName("phongban", deptId.get(), userId, ownerNhanVienId, role)
            .orElse("phòng ban #" + deptId.get());
      }
      if (matches.isEmpty()) {
        return "Hiện chưa có nhân viên nào giữ chức vụ " + positionName + departmentSuffix + ".";
      }
      if (matches.size() == 1) {
        Map<String, Object> employee = matches.get(0);
        return positionName + departmentSuffix + " là " + cleanDataText(String.valueOf(employee.get("tenNv")))
            + " (#" + employee.get("id") + ").";
      }

      StringBuilder answer = new StringBuilder("Các nhân viên giữ chức vụ ")
          .append(positionName)
          .append(departmentSuffix)
          .append(":\n");
      for (Map<String, Object> employee : matches) {
        answer.append("- #")
            .append(employee.get("id"))
            .append(": ")
            .append(cleanDataText(String.valueOf(employee.get("tenNv"))))
            .append("\n");
      }
      return answer.toString().trim();
    }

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
        if (pb != null && String.valueOf(pb).equals(String.valueOf(deptId.get()))) {
          filtered.add(r);
        }
      }
      String deptName = resolveLookupName("phongban", deptId.get(), userId, ownerNhanVienId, role).orElse("phong ban #" + deptId.get());
      if (filtered.isEmpty()) {
        return "Khong co nhan vien thuoc " + deptName + ".";
      }
      if (containsAny(q, "bao nhieu", "co may", "count")) {
        return "So nhan vien thuoc " + deptName + ": " + filtered.size() + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Nhan vien thuoc ").append(deptName).append(":\n");
      int max = Math.min(filtered.size(), 50);
      for (int i = 0; i < max; i++) {
        Map<String, Object> e = filtered.get(i);
        sb.append("- #").append(String.valueOf(e.get("id"))).append(": ").append(cleanDataText(String.valueOf(e.get("tenNv")))).append("\n");
      }
      if (filtered.size() > max) {
        sb.append("... (con ").append(filtered.size() - max).append(" nguoi)\n");
      }
      return sb.toString().trim();
    }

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
        if (cv != null && String.valueOf(cv).equals(String.valueOf(posId.get()))) {
          filtered.add(r);
        }
      }
      String posName = resolveLookupName("chucvu", posId.get(), userId, ownerNhanVienId, role).orElse("chuc vu #" + posId.get());
      if (filtered.isEmpty()) {
        return "Khong co nhan vien thuoc " + posName + ".";
      }
      if (containsAny(q, "bao nhieu", "co may", "count")) {
        return "So nhan vien thuoc " + posName + ": " + filtered.size() + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Nhan vien thuoc ").append(posName).append(":\n");
      int max = Math.min(filtered.size(), 50);
      for (int i = 0; i < max; i++) {
        Map<String, Object> e = filtered.get(i);
        sb.append("- #").append(String.valueOf(e.get("id"))).append(": ").append(cleanDataText(String.valueOf(e.get("tenNv")))).append("\n");
      }
      if (filtered.size() > max) {
        sb.append("... (con ").append(filtered.size() - max).append(" nguoi)\n");
      }
      return sb.toString().trim();
    }

    if (elevated && containsAny(q, "moi vao", "vao gan day", "gan day nhat", "moi nhat", "nhan su moi") && containsAny(q, "nhan vien", "nhan su", "ai")) {
      int topN = parseTopN(raw).orElse(containsAny(q, "nhung ai", "danh sach") ? 5 : 1);
      Map contractPage = hrm.contracts(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 300);
      List<Map<String, Object>> contracts = extractContent(contractPage);
      List<Map<String, Object>> withStartDate = new ArrayList<>();
      for (Map<String, Object> contract : contracts) {
        LocalDateTime start = tryParseLocalDateTime(String.valueOf(contract.get("ngayVaoLam"))).orElse(null);
        Integer employeeId = toInt(contract.get("nhanVienId"));
        if (start != null && employeeId != null) {
          withStartDate.add(contract);
        }
      }
      if (withStartDate.isEmpty()) {
        return "Khong co du lieu ngay vao lam de xac dinh nhan vien moi nhat.";
      }
      withStartDate.sort(Comparator.<Map<String, Object>, LocalDateTime>comparing(
          c -> tryParseLocalDateTime(String.valueOf(c.get("ngayVaoLam"))).orElse(LocalDateTime.MIN)
      ).reversed());
      if (topN <= 1) {
        Map<String, Object> first = withStartDate.get(0);
        Integer employeeId = toInt(first.get("nhanVienId"));
        return "Nhan vien moi vao gan day nhat la "
            + loadEmployeeLabel(userId, ownerNhanVienId, role, employeeId, false)
            + ", ngay vao lam " + shortDate(String.valueOf(first.get("ngayVaoLam")))
            + " theo hop dong " + String.valueOf(first.get("maHopDong")) + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Top ").append(Math.min(topN, withStartDate.size())).append(" nhan vien moi vao gan day nhat:\n");
      int max = Math.min(topN, withStartDate.size());
      Set<Integer> seen = new LinkedHashSet<>();
      int added = 0;
      for (Map<String, Object> contract : withStartDate) {
        Integer employeeId = toInt(contract.get("nhanVienId"));
        if (employeeId == null || seen.contains(employeeId)) continue;
        seen.add(employeeId);
        sb.append("- ").append(loadEmployeeLabel(userId, ownerNhanVienId, role, employeeId, false))
            .append(" | vao lam ").append(shortDate(String.valueOf(contract.get("ngayVaoLam"))))
            .append(" | ").append(String.valueOf(contract.get("maHopDong"))).append("\n");
        added++;
        if (added >= max) break;
      }
      return sb.toString().trim();
    }

    if (isEmployeeAggregateQuery(q)) {
      if (selfOnly) {
        return selfOnlyAggregateMessage();
      }
      Map page = hrm.employees(userId, String.valueOf(ownerNhanVienId), role, null, 0, 1);
      Object total = page == null ? null : page.get("totalElements");
      if (total == null) {
        return "Chua lay duoc tong so nhan vien (HRM_UNAVAILABLE).";
      }
      return "Tong so nhan vien hien co: " + total + ".";
    }

    if (elevated && containsAny(q, "quy luong", "tong quy luong", "tong luong thang", "tong thu nhap thang")) {
      if (ym.isEmpty()) {
        return "Hay noi ro thang/nam. Vi du: \"Quy luong thang 04/2026\".";
      }
      YearMonth target = ym.get();
      Map pPage = hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, null, 0, 500);
      List<Map<String, Object>> rows = filterPayroll(extractContent(pPage), Optional.of(target), Optional.empty());
      if (rows.isEmpty()) {
        return "Khong co du lieu bang luong trong " + target.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      BigDecimal totalAmount = BigDecimal.ZERO;
      for (Map<String, Object> row : rows) {
        totalAmount = totalAmount.add(toMoneyDecimal(row.get("tongThuNhap")));
      }
      return "Quy luong thang " + target.format(DateTimeFormatter.ofPattern("MM/yyyy"))
          + ": " + formatMoney(totalAmount) + " cho " + rows.size() + " bang luong.";
    }

    if (elevated && containsAny(q, "chua co bang luong", "chua tao bang luong", "nhan vien chua co luong")) {
      if (ym.isEmpty()) {
        return "Hay noi ro thang/nam. Vi du: \"Nhan vien chua co bang luong thang 04/2026\".";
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
        return "Tat ca nhan vien hien co deu da co bang luong thang " + target.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Nhan vien chua co bang luong thang ")
          .append(target.format(DateTimeFormatter.ofPattern("MM/yyyy")))
          .append(":\n");
      int max = Math.min(missing.size(), 20);
      for (int i = 0; i < max; i++) {
        Map<String, Object> employee = missing.get(i);
        sb.append("- ").append(formatEmployeeLabel(employee, toInt(employee.get("id")))).append("\n");
      }
      if (missing.size() > max) {
        sb.append("... (con ").append(missing.size() - max).append(" nguoi)\n");
      }
      return sb.toString().trim();
    }

    if (elevated && containsAny(q, "luong phong ban", "bang luong phong ban", "quy luong phong ban")) {
      if (ym.isEmpty()) {
        return "Hay noi ro thang/nam. Vi du: \"Bang luong phong ban IT thang 04/2026\".";
      }
      Optional<Integer> deptId = resolveLookupId("phongban", raw, userId, ownerNhanVienId, role);
      if (deptId.isEmpty()) {
        deptId = resolveLookupIdByAnyMention("phongban", raw, userId, ownerNhanVienId, role);
      }
      if (deptId.isEmpty()) {
        return "Hay ghi ro ten phong ban. Vi du: \"Bang luong phong ban IT thang 04/2026\".";
      }
      YearMonth target = ym.get();
      String deptName = resolveLookupName("phongban", deptId.get(), userId, ownerNhanVienId, role).orElse("phong ban #" + deptId.get());
      Set<Integer> employeeIds = resolveDepartmentEmployeeIdsForMonth(userId, ownerNhanVienId, role, deptId.get(), target);
      if (employeeIds.isEmpty()) {
        return "Khong co nhan vien thuoc " + deptName + " trong " + target.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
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
        return "Khong co bang luong nao cua " + deptName + " trong " + target.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      filtered.sort(Comparator.<Map<String, Object>, BigDecimal>comparing(r -> toMoneyDecimal(r.get("tongThuNhap"))).reversed());
      StringBuilder sb = new StringBuilder();
      sb.append("Bang luong cua ").append(deptName).append(" thang ")
          .append(target.format(DateTimeFormatter.ofPattern("MM/yyyy"))).append(":\n");
      sb.append("- Tong quy luong: ").append(formatMoney(totalAmount)).append("\n");
      sb.append("- So bang luong: ").append(filtered.size()).append("\n");
      int max = Math.min(filtered.size(), 20);
      for (int i = 0; i < max; i++) {
        Map<String, Object> row = filtered.get(i);
        sb.append("- ")
            .append(loadEmployeeLabel(userId, ownerNhanVienId, role, toInt(row.get("nhanVienId")), false))
            .append(": ").append(formatMoney(row.get("tongThuNhap"))).append("\n");
      }
      if (filtered.size() > max) {
        sb.append("... (con ").append(filtered.size() - max).append(" dong)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "so sanh", "chenh lech", "khac nhau") && containsAny(q, "luong", "bang luong", "thu nhap")) {
      ComparisonMonths comparison = resolveComparisonMonths(raw);
      if (comparison == null) {
        return "Hay noi ro 2 thang can so sanh. Vi du: \"So sanh luong thang 04/2026 va 05/2026 cua toi\".";
      }
      Map payrollPage = selfOnly
          ? hrm.myPayroll(userId, String.valueOf(ownerNhanVienId), role, 0, 500)
          : hrm.payroll(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(payrollPage);
      BigDecimal firstAmount = payrollAmountForMonth(rows, comparison.first);
      BigDecimal secondAmount = payrollAmountForMonth(rows, comparison.second);
      if (firstAmount == null || secondAmount == null) {
        return "Khong du du lieu bang luong de so sanh giua "
            + comparison.first.format(DateTimeFormatter.ofPattern("MM/yyyy")) + " va "
            + comparison.second.format(DateTimeFormatter.ofPattern("MM/yyyy")) + " cua " + employeeLabel + ".";
      }
      BigDecimal diff = secondAmount.subtract(firstAmount);
      return "So sanh luong cua " + employeeLabel + ":\n"
          + "- " + comparison.first.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ": " + formatMoney(firstAmount) + "\n"
          + "- " + comparison.second.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ": " + formatMoney(secondAmount) + "\n"
          + "- Chenh lech: " + formatSignedMoney(diff) + ".";
    }

    if (containsAny(q, "so sanh", "chenh lech", "khac nhau") && containsAny(q, "ngay cong", "cong thang", "thoi gian lam viec")) {
      ComparisonMonths comparison = resolveComparisonMonths(raw);
      if (comparison == null) {
        return "Hay noi ro 2 thang can so sanh. Vi du: \"So sanh ngay cong thang 04/2026 va 05/2026 cua toi\".";
      }
      Map workTimePage = hrm.workTime(userId, String.valueOf(ownerNhanVienId), role, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(workTimePage);
      Map<String, Object> first = workTimeForMonth(rows, comparison.first);
      Map<String, Object> second = workTimeForMonth(rows, comparison.second);
      if (first == null || second == null) {
        return "Khong du du lieu ngay cong de so sanh giua "
            + comparison.first.format(DateTimeFormatter.ofPattern("MM/yyyy")) + " va "
            + comparison.second.format(DateTimeFormatter.ofPattern("MM/yyyy")) + " cua " + employeeLabel + ".";
      }
      BigDecimal firstDays = toMoneyDecimal(first.get("soNgayCongTinhLuong"));
      BigDecimal secondDays = toMoneyDecimal(second.get("soNgayCongTinhLuong"));
      BigDecimal diff = secondDays.subtract(firstDays);
      return "So sanh ngay cong cua " + employeeLabel + ":\n"
          + "- " + comparison.first.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ": " + stripTrailingZeros(firstDays) + " cong tinh luong\n"
          + "- " + comparison.second.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ": " + stripTrailingZeros(secondDays) + " cong tinh luong\n"
          + "- Chenh lech: " + stripTrailingZeros(diff) + " cong.";
    }

    if (elevated && containsAny(q, "top", "cao nhat", "luong cao nhat", "luong cao")) {
      int topN = parseTopN(raw).orElse(10);
      Optional<YearMonth> target = ym.isPresent() ? ym : parseYearMonthOrNow(raw);
      if (target.isEmpty()) {
        return "Hay ghi ro thang/nam. Vi du: \"Top 10 luong cao nhat thang 04/2026\".";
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
        return "Khong co du lieu luong trong " + t.format(DateTimeFormatter.ofPattern("MM/yyyy")) + ".";
      }
      filtered.sort(Comparator.<Map<String, Object>, BigDecimal>comparing(r -> toMoneyDecimal(r.get("tongThuNhap"))).reversed());
      StringBuilder sb = new StringBuilder();
      sb.append("Top ").append(Math.min(topN, filtered.size())).append(" luong cao nhat thang ")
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
        return "Khong co hop dong nao sap het han trong " + days + " ngay toi.";
      }
      filtered.sort(Comparator.<Map<String, Object>, LocalDateTime>comparing(r -> tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(LocalDateTime.MAX)));
      StringBuilder sb = new StringBuilder();
      sb.append("Hop dong sap het han trong ").append(days).append(" ngay toi:\n");
      int max = Math.min(filtered.size(), 30);
      for (int i = 0; i < max; i++) {
        Map<String, Object> r = filtered.get(i);
        LocalDateTime end = tryParseLocalDateTime(String.valueOf(r.get("ngayKetThuc"))).orElse(null);
        long remain = end == null ? -1 : ChronoUnit.DAYS.between(LocalDate.now(), end.toLocalDate());
        sb.append("- ").append(String.valueOf(r.get("maHopDong")))
            .append(" | ").append(loadEmployeeLabel(userId, ownerNhanVienId, role, toInt(r.get("nhanVienId")), false))
            .append(" | het han ").append(shortDate(String.valueOf(r.get("ngayKetThuc"))));
        if (remain >= 0) {
          sb.append(" (con ").append(remain).append(" ngay)");
        }
        sb.append("\n");
      }
      if (filtered.size() > max) {
        sb.append("... (con ").append(filtered.size() - max).append(" hop dong)\n");
      }
      return sb.toString().trim();
    }

    if (elevated && containsAny(q, "chua hoan thanh", "unfinished") && containsAny(q, "cong tac", "lich cong tac", "trip")) {
      Map tPage = hrm.businessTrips(userId, String.valueOf(ownerNhanVienId), role, null, null, false, 0, 100);
      List<Map<String, Object>> rows = extractContent(tPage);
      rows = filterTrips(rows, ym, year);
      if (rows.isEmpty()) {
        return "Khong co chuyen cong tac chua hoan thanh phu hop.";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Danh sach cong tac chua hoan thanh:\n");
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
        sb.append("... (con ").append(rows.size() - max).append(" chuyen)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "luong", "bang luong", "thu nhap", "thuc nhan", "nhan bao nhieu", "nhan duoc bao nhieu", "payroll")) {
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
        return "Minh chua tim thay bang luong cua " + employeeLabel + " trong " + tf + ". Neu can xem mot ky cu the, hay hoi theo mau: \"luong thang 04/2026 cua " + employeeLabel + "\".";
      }
      rows.sort(Comparator.<Map<String, Object>, LocalDateTime>comparing(
          m -> tryParseLocalDateTime(String.valueOf(m.get("ngayThanhToan"))).orElse(LocalDateTime.MIN)
      ).reversed());

      if (ym.isPresent()) {
        Map<String, Object> first = rows.get(0);
        Integer payrollId = toInt(first.get("id"));
        Map<String, Object> payrollDetail = payrollId == null
            ? null
            : hrm.payrollDetail(userId, String.valueOf(ownerNhanVienId), role, payrollId);
        Map<String, Object> detailSource = payrollDetail != null && payrollDetail.get("id") != null
            ? payrollDetail
            : first;
        String monthLabel = ym.get().format(DateTimeFormatter.ofPattern("MM/yyyy"));
        Integer phuCapId = toInt(detailSource.get("phuCapId"));
        Integer khenThuongId = toInt(detailSource.get("khenThuongId"));
        Integer khoanTruId = toInt(detailSource.get("khoanTruId"));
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
        detail.append("- Ng\u00e0y thanh to\u00e1n: ").append(shortDate(String.valueOf(detailSource.get("ngayThanhToan")))).append("\n");
        detail.append("- T\u1ed5ng thu nh\u1eadp: ").append(formatMoney(detailSource.get("tongThuNhap"))).append("\n");
        detail.append("- Ph\u01b0\u01a1ng th\u1ee9c thanh to\u00e1n: ").append(String.valueOf(detailSource.get("phuongThucThanhToan"))).append("\n");
        detail.append("- L\u01b0\u01a1ng c\u01a1 b\u1ea3n: ").append(formatMoney(detailSource.get("luongCoBan"))).append("\n");
        detail.append("- L\u01b0\u01a1ng theo ng\u00e0y: ").append(formatMoney(detailSource.get("luongTheoNgay"))).append("\n");
        detail.append("- C\u00f4ng g\u1ed1c: ").append(valueOrZero(detailSource.get("soNgayCongGoc"))).append("\n");
        detail.append("- Ngh\u1ec9 \u0111\u00e3 duy\u1ec7t: ").append(valueOrZero(detailSource.get("tongNgayNghiDaDuyet"))).append("\n");
        detail.append("- T\u0103ng ca \u0111\u00e3 duy\u1ec7t: ").append(valueOrZero(detailSource.get("tongNgayTangCaDaDuyet"))).append("\n");
        detail.append("- C\u00f4ng t\u00ednh l\u01b0\u01a1ng: ").append(valueOrZero(detailSource.get("soNgayCongTinhLuong"))).append("\n");
        detail.append("- L\u01b0\u01a1ng c\u00f4ng th\u01b0\u1eddng: ").append(formatMoney(detailSource.get("luongCongThuong"))).append("\n");
        detail.append("- L\u01b0\u01a1ng t\u0103ng ca: ").append(formatMoney(detailSource.get("luongTangCa"))).append("\n");
        detail.append("- T\u1ed5ng ph\u1ee5 c\u1ea5p: ").append(formatMoney(detailSource.get("tongPhuCap"))).append("\n");
        detail.append("- T\u1ed5ng khen th\u01b0\u1edfng: ").append(formatMoney(detailSource.get("tongKhenThuong"))).append("\n");
        detail.append("- T\u1ed5ng kho\u1ea3n tr\u1eeb: ").append(formatMoney(detailSource.get("tongKhoanTru"))).append("\n");
        detail.append("- Ph\u1ee5 c\u1ea5p: ").append(formatPayrollItems(detailSource, "PHU_CAP", nullableText(detailSource.get("tenPhuCapId")), formatMoneyNullable(phuCapTien))).append("\n");
        detail.append("- Khen th\u01b0\u1edfng: ").append(formatPayrollItems(detailSource, "KHEN_THUONG", nullableText(detailSource.get("lyDoKhenThuongId")), formatMoneyNullable(khenThuongTien))).append("\n");
        detail.append("- Kho\u1ea3n tr\u1eeb: ").append(formatPayrollItems(detailSource, "KHOAN_TRU", nullableText(detailSource.get("tenKhoanTruId")), formatMoneyNullable(khoanTruTien)));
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

    if (containsAny(q, "ngay cong", "cham cong", "cong thang", "di lam", "thoi gian lam viec", "work time")) {
      Map wtPage = hrm.workTime(userId, String.valueOf(ownerNhanVienId), role, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(wtPage);
      rows = filterWorkTime(rows, ym, year);
      if (rows.isEmpty()) {
        String tf = ym.map(v -> v.format(DateTimeFormatter.ofPattern("MM/yyyy")))
            .orElse(year.map(String::valueOf).orElse("to\u00e0n b\u1ed9 th\u1eddi gian"));
        return "Minh chua tim thay du lieu ngay cong cua " + employeeLabel + " trong " + tf + ". Ban co the hoi ro thang, vi du: \"ngay cong thang 04/2026 cua " + employeeLabel + "\".";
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

    if (containsAny(q, "hop dong", "con hieu luc", "het hieu luc", "ngay het han", "contract")) {
      Map cPage = hrm.contracts(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 200);
      List<Map<String, Object>> rows = extractContent(cPage);
      if (rows.isEmpty()) {
        return "Minh chua tim thay hop dong cua " + employeeLabel + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Hop dong cua ").append(employeeLabel).append(":\n");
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
      if (rows.size() > max) {
        sb.append("... (con ").append(rows.size() - max).append(" dong)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "qua trinh cong tac", "thang chuc", "work history")) {
      Map whPage = hrm.workHistory(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, 0, 500);
      List<Map<String, Object>> rows = extractContent(whPage);
      if (rows.isEmpty()) {
        return "Khong co du lieu qua trinh cong tac cho " + employeeLabel + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Qua trinh cong tac cua ").append(employeeLabel).append(":\n");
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
      if (rows.size() > max) {
        sb.append("... (con ").append(rows.size() - max).append(" dong)\n");
      }
      return sb.toString().trim();
    }

    if (containsAny(q, "cong tac", "lich cong tac", "di cong tac", "chuyen cong tac", "trip")) {
      Map tPage = selfOnly
          ? hrm.myBusinessTrips(userId, String.valueOf(ownerNhanVienId), role, null, 0, 200)
          : hrm.businessTrips(userId, String.valueOf(ownerNhanVienId), role, null, effectiveEmployeeId, null, 0, 200);
      List<Map<String, Object>> rows = extractContent(tPage);
      rows = filterTrips(rows, ym, year);
      if (rows.isEmpty()) {
        return "Minh chua tim thay lich cong tac phu hop cho " + employeeLabel + ".";
      }
      StringBuilder sb = new StringBuilder();
      sb.append("Lich cong tac cua ").append(employeeLabel).append(":\n");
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
      if (rows.size() > max) {
        sb.append("... (con ").append(rows.size() - max).append(" dong)\n");
      }
      return sb.toString().trim();
    }

    Map emp = selfOnly
        ? hrm.myEmployee(userId, String.valueOf(ownerNhanVienId), role)
        : hrm.employeeDetail(userId, String.valueOf(ownerNhanVienId), role, effectiveEmployeeId);
    if (emp == null || emp.get("id") == null) {
      return "Minh chua lay duoc ho so nhan vien luc nay. Ban thu lai sau hoac kiem tra HRM service.";
    }
    return buildProfileAnswer(emp, effectiveEmployeeId, selfOnly);
  }

  private String loadEmployeeLabel(
      String userId,
      Integer ownerNhanVienId,
      String role,
      Integer employeeId,
      boolean selfOnly
  ) {
    if (employeeId == null) {
      return "nhan vien khong ro";
    }
    Map employee = selfOnly
        ? hrm.myEmployee(userId, String.valueOf(ownerNhanVienId), role)
        : hrm.employeeDetail(userId, String.valueOf(ownerNhanVienId), role, employeeId);
    return formatEmployeeLabel(employee, employeeId);
  }

  private static String formatEmployeeLabel(Map employee, Integer fallbackId) {
    if (employee == null) {
      return "nhan vien #" + fallbackId;
    }
    Object id = employee.get("id");
    Object name = employee.get("tenNv");
    if (name == null || String.valueOf(name).trim().isEmpty()) {
      Object resolvedId = id == null ? fallbackId : id;
      return "nhan vien #" + String.valueOf(resolvedId);
    }
    Object resolvedId = id == null ? fallbackId : id;
    return cleanDataText(String.valueOf(name).trim()) + " (#" + String.valueOf(resolvedId) + ")";
  }

  private static String buildProfileAnswer(Map employee, Integer fallbackId, boolean selfOnly) {
    String label = selfOnly ? "Thong tin cua ban" : "Thong tin nhan vien";
    StringBuilder sb = new StringBuilder();
    sb.append(label).append(":\n");
    sb.append("- Ten: ").append(valueOrUnknown(employee.get("tenNv"))).append(" (#")
        .append(String.valueOf(employee.get("id") == null ? fallbackId : employee.get("id"))).append(")\n");
    sb.append("- Ngay sinh: ").append(dateOrUnknown(employee.get("ngaySinh"))).append("\n");
    sb.append("- Gioi tinh: ").append(valueOrUnknown(employee.get("gioiTinh"))).append("\n");
    sb.append("- So dien thoai: ").append(valueOrUnknown(employee.get("sdt"))).append("\n");
    sb.append("- Email: ").append(valueOrUnknown(employee.get("email"))).append("\n");
    sb.append("- CCCD: ").append(valueOrUnknown(employee.get("cccd")));
    Object diaChi = employee.get("diaChi");
    if (diaChi != null && !String.valueOf(diaChi).isBlank()) {
      sb.append("\n- Dia chi: ").append(cleanDataText(String.valueOf(diaChi)));
    }
    return sb.toString().trim();
  }

  private static String valueOrUnknown(Object value) {
    if (value == null) return "chua co thong tin";
    String text = cleanDataText(String.valueOf(value));
    return text.isBlank() ? "chua co thong tin" : text;
  }

  private static String dateOrUnknown(Object value) {
    if (value == null) return "chua co thong tin";
    String text = String.valueOf(value).trim();
    if (text.isBlank() || text.equalsIgnoreCase("null")) return "chua co thong tin";
    return shortDate(text);
  }

  private static String cleanDataText(String value) {
    if (value == null) return "";
    String s = value.trim();
    s = s.replace("Nguy?n", "Nguyen");
    s = s.replace("Tr?n", "Tran");
    s = s.replace("V?n", "Van");
    s = s.replace("Th?", "Thi");
    s = s.replace("?inh", "Dinh");
    s = s.replace("?o", "Do");
    s = s.replace("?", "");
    return s.replaceAll("\\s+", " ");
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
    return r.equals("0") || r.equals("USER") || r.equals("EMPLOYEE");
  }

  private static boolean containsAny(String normalizedLower, String... needles) {
    for (String n : needles) {
      if (normalizedLower.contains(n)) return true;
    }
    return false;
  }

  private static boolean isEmployeeAggregateQuery(String normalizedLower) {
    return containsAny(
        normalizedLower,
        "bao nhieu nhan vien",
        "co bao nhieu nhan vien",
        "tong nhan vien",
        "tong so nhan vien",
        "count employee"
    );
  }

  private static String selfOnlyEmployeeMessage() {
    return "Ban khong co quyen truy cap thong tin cua nhan vien nay.";
  }

  private static String selfOnlyAggregateMessage() {
    return "Ban khong co quyen truy cap thong tin tong so nhan vien.";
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
    Matcher m = p.matcher(normalize(raw));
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

  private static boolean isOrganizationAggregateQuery(String normalizedLower) {
    return containsAny(
        normalizedLower,
        "moi vao",
        "vao gan day",
        "gan day nhat",
        "moi nhat",
        "top",
        "so sanh",
        "chenh lech",
        "sap het han"
    );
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

  private static ComparisonMonths resolveComparisonMonths(String raw) {
    List<YearMonth> mentioned = parseMentionedYearMonths(raw);
    if (mentioned.size() >= 2) {
      return new ComparisonMonths(mentioned.get(0), mentioned.get(1));
    }
    String normalized = normalize(raw);
    if (containsAny(normalized, "thang nay", "this month") && containsAny(normalized, "thang truoc", "last month")) {
      return new ComparisonMonths(YearMonth.now().minusMonths(1), YearMonth.now());
    }
    if (containsAny(normalized, "thang truoc", "last month")) {
      YearMonth previous = YearMonth.now().minusMonths(1);
      return new ComparisonMonths(previous.minusMonths(1), previous);
    }
    Optional<YearMonth> single = parseYearMonthOrNow(raw);
    if (single.isPresent()) {
      return new ComparisonMonths(single.get().minusMonths(1), single.get());
    }
    return null;
  }

  private static List<YearMonth> parseMentionedYearMonths(String raw) {
    List<YearMonth> months = new ArrayList<>();
    if (raw == null || raw.isBlank()) return months;
    Matcher direct = Pattern.compile("(?<!\\d)(\\d{1,2})\\s*/\\s*(\\d{4})(?!\\d)").matcher(raw);
    while (direct.find()) {
      int mm = Integer.parseInt(direct.group(1));
      int yy = Integer.parseInt(direct.group(2));
      if (mm >= 1 && mm <= 12) {
        months.add(YearMonth.of(yy, mm));
      }
    }
    Matcher vietnamese = Pattern.compile("(?i)thang\\s*(\\d{1,2})\\s*(?:nam)?\\s*(\\d{4})").matcher(normalize(raw));
    while (vietnamese.find()) {
      int mm = Integer.parseInt(vietnamese.group(1));
      int yy = Integer.parseInt(vietnamese.group(2));
      YearMonth ym = YearMonth.of(yy, mm);
      if (!months.contains(ym)) {
        months.add(ym);
      }
    }
    return months;
  }

  private static BigDecimal payrollAmountForMonth(List<Map<String, Object>> rows, YearMonth month) {
    if (rows == null || month == null) return null;
    for (Map<String, Object> row : rows) {
      LocalDateTime paidAt = tryParseLocalDateTime(String.valueOf(row.get("ngayThanhToan"))).orElse(null);
      if (paidAt != null && YearMonth.from(paidAt).equals(month)) {
        return toMoneyDecimal(row.get("tongThuNhap"));
      }
    }
    return null;
  }

  private static Map<String, Object> workTimeForMonth(List<Map<String, Object>> rows, YearMonth month) {
    if (rows == null || month == null) return null;
    for (Map<String, Object> row : rows) {
      YearMonth rowMonth = tryParseYearMonth(String.valueOf(row.get("thangNam"))).orElse(null);
      if (rowMonth != null && rowMonth.equals(month)) {
        return row;
      }
    }
    return null;
  }

  private static String formatSignedMoney(BigDecimal amount) {
    if (amount == null) return "0 VND";
    String prefix = amount.compareTo(BigDecimal.ZERO) > 0 ? "+" : "";
    return prefix + formatMoney(amount);
  }

  private static String stripTrailingZeros(BigDecimal value) {
    if (value == null) return "0";
    return value.stripTrailingZeros().toPlainString();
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
    sb.append("Co nhieu nhan vien phu hop. Hay noi ro hon hoac chon mot nguoi trong danh sach sau:\n");
    int max = Math.min(candidates.size(), 5);
    for (int i = 0; i < max; i++) {
      Map<String, Object> candidate = candidates.get(i);
      sb.append("- ").append(formatEmployeeLabel(candidate, toInt(candidate.get("id")))).append("\n");
    }
    if (candidates.size() > max) {
      sb.append("... (con ").append(candidates.size() - max).append(" nguoi)\n");
    }
    sb.append("Vi du: \"Luong thang 04/2026 cua Nguyen Van A (#25)\".");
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
    if (v == null) return "Khong ro";
    String s = String.valueOf(v).trim();
    return s.isEmpty() ? "Khong ro" : cleanDataText(s);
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
      String tenMuc = row.get("tenMuc") == null ? "Khong ro" : cleanDataText(String.valueOf(row.get("tenMuc")));
      matched.add(tenMuc + " - " + formatMoney(row.get("soTien")));
    }
    if (matched.isEmpty()) {
      return fallbackName + " - " + fallbackAmount;
    }
    return String.join(", ", matched);
  }

  private static String formatMoneyNullable(BigDecimal v) {
    if (v == null) return "Khong ro";
    return formatMoney(v);
  }

  private static String valueOrZero(Object v) {
    if (v == null) return "0";
    String s = String.valueOf(v).trim();
    return s.isEmpty() ? "0" : s;
  }

  private static final class ComparisonMonths {
    private final YearMonth first;
    private final YearMonth second;

    private ComparisonMonths(YearMonth first, YearMonth second) {
      this.first = first;
      this.second = second;
    }
  }
}

