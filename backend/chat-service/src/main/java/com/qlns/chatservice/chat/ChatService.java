package com.qlns.chatservice.chat;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.qlns.chatservice.ai.OpenAiCompatibleClient;
import com.qlns.chatservice.ai.OpenAiCompatibleClient.Message;
import com.qlns.chatservice.hrm.HrmClient;
import com.qlns.chatservice.web.NotFoundException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChatService {
  private static final Charset WINDOWS_1252 = Charset.forName("windows-1252");
  private final ChatThreadRepository threadRepo;
  private final ChatMessageRepository messageRepo;
  private final OpenAiCompatibleClient ai;
  private final HrmClient hrm;
  private final ObjectMapper om;
  private final HrmRuleAssistant ruleAssistant;

  public ChatService(
      ChatThreadRepository threadRepo,
      ChatMessageRepository messageRepo,
      OpenAiCompatibleClient ai,
      HrmClient hrm,
      ObjectMapper om,
      HrmRuleAssistant ruleAssistant
  ) {
    this.threadRepo = threadRepo;
    this.messageRepo = messageRepo;
    this.ai = ai;
    this.hrm = hrm;
    this.om = om;
    this.ruleAssistant = ruleAssistant;
  }

  public List<ChatThreadEntity> listThreads(Integer ownerNhanVienId) {
    return threadRepo.findByOwnerNhanVienIdOrderByUpdatedAtDesc(ownerNhanVienId);
  }

  @Transactional
  public ChatThreadEntity createThread(Integer ownerNhanVienId, String title) {
    LocalDateTime now = LocalDateTime.now();
    ChatThreadEntity t = new ChatThreadEntity();
    t.setOwnerNhanVienId(ownerNhanVienId);
    t.setTitle(title == null || title.isBlank() ? "Hoi thoai" : title.trim());
    t.setCreatedAt(now);
    t.setUpdatedAt(now);
    return threadRepo.save(t);
  }

  public ChatThreadEntity getThreadOwned(Integer threadId, Integer ownerNhanVienId) {
    ChatThreadEntity t = threadRepo.findById(threadId).orElseThrow(() -> new NotFoundException("Khong tim thay hoi thoai"));
    if (!t.getOwnerNhanVienId().equals(ownerNhanVienId)) {
      throw new NotFoundException("Khong tim thay hoi thoai");
    }
    return t;
  }

  public List<ChatMessageEntity> listMessages(Integer threadId, Integer ownerNhanVienId) {
    getThreadOwned(threadId, ownerNhanVienId);
    List<ChatMessageEntity> messages = messageRepo.findByThreadIdOrderByIdAsc(threadId);
    messages.forEach(message -> {
      if ("ASSISTANT".equals(message.getSender())) {
        message.setContent(repairText(message.getContent()));
      }
    });
    return messages;
  }

  @Transactional
  public void deleteThread(Integer threadId, Integer ownerNhanVienId) {
    threadRepo.delete(getThreadOwned(threadId, ownerNhanVienId));
  }

  @Transactional
  public ChatMessageEntity appendUserMessage(Integer threadId, Integer ownerNhanVienId, String content) {
    ChatThreadEntity t = getThreadOwned(threadId, ownerNhanVienId);
    ChatMessageEntity m = new ChatMessageEntity();
    m.setThreadId(t.getId());
    m.setSender("USER");
    m.setContent(content);
    m.setCreatedAt(LocalDateTime.now());
    ChatMessageEntity saved = messageRepo.save(m);
    t.setUpdatedAt(LocalDateTime.now());
    threadRepo.save(t);
    return saved;
  }

  @Transactional
  public ChatMessageEntity appendAssistantMessage(Integer threadId, Integer ownerNhanVienId, String content) {
    ChatThreadEntity t = getThreadOwned(threadId, ownerNhanVienId);
    ChatMessageEntity m = new ChatMessageEntity();
    m.setThreadId(t.getId());
    m.setSender("ASSISTANT");
    m.setContent(content);
    m.setCreatedAt(LocalDateTime.now());
    ChatMessageEntity saved = messageRepo.save(m);
    t.setUpdatedAt(LocalDateTime.now());
    threadRepo.save(t);
    return saved;
  }

  @Transactional
  public ChatMessageEntity askAi(Integer threadId, Integer ownerNhanVienId, String userId, String role, String userMessage) {
    appendUserMessage(threadId, ownerNhanVienId, userMessage);

    // Prefer deterministic answers for structured HRM queries
    // to reduce hallucination on payroll, work time, contracts and trips.
    String normalized = normalize(userMessage);
    if (isCapabilityQuery(normalized)) {
      return appendAssistantMessage(threadId, ownerNhanVienId, capabilityMessage(role));
    }
    Optional<Integer> explicitEmployeeId = parseEmployeeId(userMessage);
    if (isSelfOnly(role) && explicitEmployeeId.isPresent() && !explicitEmployeeId.get().equals(ownerNhanVienId)) {
      return appendAssistantMessage(threadId, ownerNhanVienId, selfOnlyEmployeeMessage());
    }
    if (isSelfOnly(role) && isEmployeeAggregateQuery(normalized)) {
      return appendAssistantMessage(threadId, ownerNhanVienId, selfOnlyAggregateMessage());
    }
    if (isStructuredDeterministicQuery(normalized)) {
      String deterministic = ruleAssistant.answer(userMessage, userId, ownerNhanVienId, role);
      return appendAssistantMessage(threadId, ownerNhanVienId, deterministic);
    }

    List<ChatMessageEntity> history = messageRepo.findByThreadIdOrderByIdAsc(threadId);
    List<Message> msgs = history.stream()
        .map(h -> new Message(h.getSender().equals("ASSISTANT") ? "assistant" : "user", h.getContent()))
        .collect(Collectors.toList());

    String contextJson = buildHrmContextJson(userMessage, userId, String.valueOf(ownerNhanVienId), role, history);
    boolean detailMode = isDetailMode(normalize(userMessage));

    String system = ""
        + "Ban la tro ly HRM. Tra loi bang tieng Viet, bam sat CONTEXT.\n"
        + "Muc tieu: dung du lieu, gon, de doc.\n"
        + "Quy tac dinh dang:\n"
        + "- Mac dinh tra loi toi da 3 dong.\n"
        + "- Neu nguoi dung yeu cau 'chi tiet' thi toi da 8 dong.\n"
        + "- Khong bao gio mo dau bang 'Dua tren thong tin trong CONTEXT' hoac nhac den CONTEXT.\n"
        + "- Tra loi tu nhien nhu tro ly noi chuyen truc tiep voi nguoi dung.\n"
        + "- Neu khong co du lieu: bat dau bang 'Khong co du lieu ...'.\n"
        + "- Neu thieu dieu kien loc: noi ro can bo sung gi (thang/nam, nhan vien).\n"
        + "- Khong biet thi noi khong biet, khong tu suy dien ngoai CONTEXT.\n"
        + "DETAIL_MODE=" + (detailMode ? "ON" : "OFF") + "\n\n"
        + "CONTEXT (JSON):\n"
        + contextJson;

    String answer = cleanAiAnswer(repairText(ai.chatCompletion(repairText(system), msgs)));
    if (shouldFallback(answer)) {
      answer = repairText(ruleAssistant.answer(userMessage, userId, ownerNhanVienId, role));
    }
    return appendAssistantMessage(threadId, ownerNhanVienId, answer);
  }

  static String repairText(String text) {
    if (text == null || text.isBlank()) return text;
    String current = text;
    for (int i = 0; i < 4; i++) {
      if (!looksBrokenVietnamese(current)) break;
      String iso = new String(current.getBytes(StandardCharsets.ISO_8859_1), StandardCharsets.UTF_8);
      String win = new String(current.getBytes(WINDOWS_1252), StandardCharsets.UTF_8);
      String repaired = pickBetterText(current, iso, win);
      if (repaired.equals(current)) break;
      current = repaired;
    }
    return current;
  }

  private static String cleanAiAnswer(String answer) {
    if (answer == null || answer.isBlank()) return answer;
    String text = answer.trim();
    String normalized = normalize(text);
    if (!normalized.startsWith("dua tren thong tin trong context")
        && !normalized.startsWith("dua tren context")
        && !normalized.startsWith("theo context")) {
      return text;
    }

    int comma = text.indexOf(',');
    int colon = text.indexOf(':');
    int cutAt = -1;
    if (comma >= 0 && colon >= 0) cutAt = Math.min(comma, colon);
    else if (comma >= 0) cutAt = comma;
    else if (colon >= 0) cutAt = colon;
    if (cutAt < 0 || cutAt + 1 >= text.length()) {
      return text;
    }
    String cleaned = text.substring(cutAt + 1).trim();
    return cleaned.isBlank() ? text : cleaned;
  }

  private static String pickBetterText(String current, String iso, String win) {
    String best = current;
    int bestScore = brokenVietnameseScore(current);
    int isoScore = brokenVietnameseScore(iso);
    if (isoScore < bestScore) {
      best = iso;
      bestScore = isoScore;
    }
    int winScore = brokenVietnameseScore(win);
    if (winScore < bestScore) {
      best = win;
    }
    return best;
  }

  private static int brokenVietnameseScore(String text) {
    if (text == null || text.isBlank()) return 0;
    int score = 0;
    String[] markers = {"Ã", "Â", "Ä", "Å", "Æ", "á»", "áº", "â€", "â€¢", "�"};
    for (String marker : markers) {
      int index = -1;
      while ((index = text.indexOf(marker, index + 1)) >= 0) {
        score++;
      }
    }
    return score;
  }

  private static boolean looksBrokenVietnamese(String text) {
    return brokenVietnameseScore(text) > 0;
  }

  private static boolean isStructuredDeterministicQuery(String normalizedLower) {
    if (normalizedLower == null || normalizedLower.isBlank()) return false;
    if (normalizedLower.contains("#")) return true;
    if (isEmployeeAggregateQuery(normalizedLower)) return true;
    if (containsAny(normalizedLower, "bang luong", "payroll")) return true;
    if (containsAny(normalizedLower, "luong", "thu nhap", "thuc nhan", "nhan bao nhieu", "nhan duoc bao nhieu")
        && (parseYearMonth(normalizedLower).isPresent()
            || containsAny(normalizedLower, "thang nay", "thang truoc", "nam nay", "nam truoc", "cua toi"))) {
      return true;
    }
    return containsAny(
        normalizedLower,
        "truong phong",
        "quan ly phong",
        "ai la giam doc",
        "ai la tong giam doc",
        "ai lam",
        "giu chuc vu",
        "phu trach phong",
        "thuoc phong nao",
        "phong ban nao",
        "chuc vu gi",
        "thong tin",
        "thong tin ca nhan",
        "ho so",
        "profile",
        "sinh ngay nao",
        "ngay sinh",
        "so dien thoai",
        "sdt",
        "email",
        "cccd",
        "dia chi",
        "quoc tich",
        "ton giao",
        "ngay cong",
        "cham cong",
        "cong thang",
        "di lam",
        "thoi gian lam viec",
        "work time",
        "hop dong",
        "contract",
        "qua trinh cong tac",
        "work history",
        "cong tac",
        "lich cong tac",
        "trip",
        "phu cap",
        "allowance",
        "khoan tru",
        "deduction",
        "khen thuong",
        "reward",
        "nhan vien",
        "employee"
    );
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

  private static boolean isCapabilityQuery(String normalizedLower) {
    return containsAny(
        normalizedLower,
        "toi co the hoi duoc nhung gi",
        "co the hoi duoc nhung gi",
        "hoi duoc nhung gi",
        "ban co the lam gi",
        "chatbox hoi duoc gi",
        "huong dan hoi"
    );
  }

  private static String capabilityMessage(String role) {
    if (isSelfOnly(role)) {
      return "Ban co the hoi ve thong tin ca nhan, bang luong, ngay cong, hop dong va lich cong tac cua chinh minh. Vi du: \"luong thang nay cua toi\", \"ngay cong thang nay cua toi\", \"hop dong cua toi\".";
    }
    return "Ban co the tra cuu nhan vien, bang luong, ngay cong, hop dong, lich cong tac va cac thong ke tong hop. Vi du: \"top 10 luong cao nhat thang 04/2026\", \"hop dong sap het han trong 60 ngay\", \"nhan vien theo phong ban IT\".";
  }

  private static String selfOnlyEmployeeMessage() {
    return "Ban khong co quyen truy cap thong tin cua nhan vien nay.";
  }

  private static String selfOnlyAggregateMessage() {
    return "Ban khong co quyen truy cap thong tin tong so nhan vien.";
  }

  private static boolean shouldFallback(String answer) {
    if (answer == null) return true;
    return answer.equals("AI_DISABLED")
        || answer.startsWith("AI loi HTTP")
        || answer.startsWith("AI loi:");
  }

  private String buildHrmContextJson(String userMessage, String userId, String ownerNhanVienId, String role, List<ChatMessageEntity> history) {
    Map<String, Object> ctx = new LinkedHashMap<>();

    String raw = userMessage == null ? "" : userMessage;
    String q = normalize(raw);
    boolean selfOnly = isSelfOnly(role);

    Integer explicitEmployee = parseEmployeeId(raw).orElse(null);
    Integer namedEmployee = explicitEmployee == null ? resolveEmployeeIdByName(q, userId, ownerNhanVienId, role).orElse(null) : null;
    Integer memoryEmployee = null;

    TimeQuery explicitTime = parseTimeQuery(raw);
    TimeQuery memoryTime = TimeQuery.none();

    Intent intent = detectIntent(q);
    Intent memoryIntent = Intent.UNKNOWN;

    if ((explicitEmployee == null && namedEmployee == null) || !explicitTime.hasFilter() || intent == Intent.UNKNOWN) {
      MemoryHint hint = resolveMemoryFromHistory(history, userId, ownerNhanVienId, role);
      memoryEmployee = hint.employeeId;
      memoryTime = hint.time;
      memoryIntent = hint.intent;
    }

    Integer effectiveEmployeeId;
    if (explicitEmployee != null) effectiveEmployeeId = explicitEmployee;
    else if (namedEmployee != null) effectiveEmployeeId = namedEmployee;
    else if (!selfOnly && memoryEmployee != null) effectiveEmployeeId = memoryEmployee;
    else effectiveEmployeeId = Integer.valueOf(ownerNhanVienId);

    if (selfOnly && effectiveEmployeeId != null && !String.valueOf(effectiveEmployeeId).equals(ownerNhanVienId)) {
      ctx.put("error", "FORBIDDEN_EMPLOYEE_SCOPE");
      ctx.put("hint", "Tai khoan hien tai chi xem duoc du lieu cua chinh minh.");
      ctx.put("myEmployee", hrm.myEmployee(userId, ownerNhanVienId, role));
      return toJson(ctx);
    }

    TimeQuery tq = explicitTime.hasFilter() ? explicitTime : memoryTime;
    Intent resolvedIntent = intent == Intent.UNKNOWN ? memoryIntent : intent;
    if (resolvedIntent == Intent.UNKNOWN) resolvedIntent = Intent.PROFILE;

    ctx.put("resolved", Map.of(
        "employeeId", effectiveEmployeeId,
        "employeeFromMemory", explicitEmployee == null && namedEmployee == null && memoryEmployee != null,
        "timeFromMemory", !explicitTime.hasFilter() && memoryTime.hasFilter(),
        "intentFromMemory", intent == Intent.UNKNOWN && memoryIntent != Intent.UNKNOWN,
        "intent", resolvedIntent.name()
    ));

    try {
      if (resolvedIntent == Intent.PAYROLL) {
        Map payrollPage = selfOnly
            ? hrm.myPayroll(userId, ownerNhanVienId, role, 0, 100)
            : hrm.payroll(userId, ownerNhanVienId, role, null, effectiveEmployeeId, 0, 200);
        ctx.put("employeeId", effectiveEmployeeId);
        ctx.put("payroll", filterPayrollByTime(payrollPage, tq));
      }

      if (resolvedIntent == Intent.WORK_TIME) {
        Map wt = hrm.workTime(userId, ownerNhanVienId, role, effectiveEmployeeId, 0, 200);
        ctx.put("employeeId", effectiveEmployeeId);
        ctx.put("workTime", filterWorkTimeByTime(wt, tq));
      }

      if (resolvedIntent == Intent.CONTRACT) {
        Map contracts = hrm.contracts(userId, ownerNhanVienId, role, null, effectiveEmployeeId, 0, 50);
        ctx.put("employeeId", effectiveEmployeeId);
        ctx.put("contracts", contracts);
      }

      if (resolvedIntent == Intent.WORK_HISTORY) {
        Map wh = hrm.workHistory(userId, ownerNhanVienId, role, null, effectiveEmployeeId, 0, 100);
        ctx.put("employeeId", effectiveEmployeeId);
        ctx.put("workHistory", wh);
      }

      if (resolvedIntent == Intent.BUSINESS_TRIP) {
        Map trips = selfOnly
            ? hrm.myBusinessTrips(userId, ownerNhanVienId, role, null, 0, 50)
            : hrm.businessTrips(userId, ownerNhanVienId, role, null, effectiveEmployeeId, null, 0, 50);
        ctx.put("employeeId", effectiveEmployeeId);
        ctx.put("businessTrips", filterTripsByTime(trips, tq));
      }

      if (resolvedIntent == Intent.ALLOWANCE) {
        ctx.put("allowances", hrm.allowances(userId, ownerNhanVienId, role, null, 0, 200));
      }
      if (resolvedIntent == Intent.DEDUCTION) {
        ctx.put("deductions", hrm.deductions(userId, ownerNhanVienId, role, null, 0, 200));
      }
      if (resolvedIntent == Intent.REWARD) {
        ctx.put("rewards", hrm.rewards(userId, ownerNhanVienId, role, null, 0, 200));
      }

      if (ctx.size() <= 1 || resolvedIntent == Intent.PROFILE) {
        Map employee = selfOnly
            ? hrm.myEmployee(userId, ownerNhanVienId, role)
            : hrm.employeeDetail(userId, ownerNhanVienId, role, effectiveEmployeeId);
        ctx.put("employeeId", effectiveEmployeeId);
        ctx.put("employee", enrichEmployee(employee, userId, ownerNhanVienId, role));
      }
    } catch (Exception e) {
      ctx.put("error", "CONTEXT_BUILD_FAILED");
    }

    return toJson(ctx);
  }

  private Map<String, Object> enrichEmployee(Map employee, String userId, String ownerNhanVienId, String role) {
    if (employee == null) return Map.of();
    Map<String, Object> out = new LinkedHashMap<>(employee);
    enrichLookupName(out, "phongBanId", "phongBanName", "phongban", userId, ownerNhanVienId, role);
    enrichLookupName(out, "chucVuId", "chucVuName", "chucvu", userId, ownerNhanVienId, role);
    enrichLookupName(out, "bangCapId", "bangCapName", "bangcap", userId, ownerNhanVienId, role);
    enrichLookupName(out, "chuyenMonId", "chuyenMonName", "chuyenmon", userId, ownerNhanVienId, role);
    enrichLookupName(out, "quocTichId", "quocTichName", "quoctich", userId, ownerNhanVienId, role);
    enrichLookupName(out, "tonGiaoId", "tonGiaoName", "tongiao", userId, ownerNhanVienId, role);
    return out;
  }

  private void enrichLookupName(
      Map<String, Object> row,
      String idKey,
      String nameKey,
      String lookupType,
      String userId,
      String ownerNhanVienId,
      String role
  ) {
    if (row == null) return;
    if (row.get(nameKey) != null && !String.valueOf(row.get(nameKey)).isBlank()) return;
    Object idObj = row.get(idKey);
    if (idObj == null) return;
    String idText = String.valueOf(idObj).trim();
    if (idText.isBlank()) return;

    Object lookup = hrm.lookup(userId, ownerNhanVienId, role, lookupType);
    if (!(lookup instanceof List)) return;
    for (Object item : (List<?>) lookup) {
      if (!(item instanceof Map)) continue;
      Object lid = ((Map<?, ?>) item).get("id");
      Object lname = ((Map<?, ?>) item).get("name");
      if (lid == null || lname == null) continue;
      if (idText.equals(String.valueOf(lid))) {
        row.put(nameKey, String.valueOf(lname));
        return;
      }
    }
  }

  private MemoryHint resolveMemoryFromHistory(List<ChatMessageEntity> history, String userId, String ownerNhanVienId, String role) {
    if (history == null || history.isEmpty()) return new MemoryHint(null, TimeQuery.none(), Intent.UNKNOWN);
    Integer emp = null;
    TimeQuery time = TimeQuery.none();
    Intent intent = Intent.UNKNOWN;

    for (int i = history.size() - 1; i >= 0; i--) {
      ChatMessageEntity m = history.get(i);
      if (!"USER".equals(m.getSender())) continue;
      String content = m.getContent() == null ? "" : m.getContent();
      String q = normalize(content);

      if (emp == null) {
        Integer byId = parseEmployeeId(content).orElse(null);
        if (byId != null) emp = byId;
        else emp = resolveEmployeeIdByName(q, userId, ownerNhanVienId, role).orElse(null);
      }
      if (!time.hasFilter()) time = parseTimeQuery(content);
      if (intent == Intent.UNKNOWN) intent = detectIntent(q);

      if (emp != null && time.hasFilter() && intent != Intent.UNKNOWN) break;
    }
    return new MemoryHint(emp, time, intent);
  }

  private String toJson(Object obj) {
    try {
      return om.writerWithDefaultPrettyPrinter().writeValueAsString(obj);
    } catch (Exception e) {
      return "{}";
    }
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

  private static String normalize(String s) {
    String t = s == null ? "" : s.toLowerCase();
    t = Normalizer.normalize(t, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    t = t.replace('\u0111', 'd');
    return t;
  }

  private static boolean isDetailMode(String normalizedLower) {
    return containsAny(normalizedLower, "chi tiet", "day du", "liet ke", "phan tich", "so sanh");
  }

  private static Optional<Integer> parseEmployeeId(String raw) {
    if (raw == null) return Optional.empty();
    Pattern p = Pattern.compile("(?i)(nhan\\s*vien|employee)\\s*#?\\s*(\\d+)|#(\\d+)");
    Matcher m = p.matcher(normalize(raw));
    if (!m.find()) return Optional.empty();
    String v = m.group(2) != null ? m.group(2) : m.group(3);
    if (v == null) return Optional.empty();
    try {
      return Optional.of(Integer.parseInt(v));
    } catch (NumberFormatException e) {
      return Optional.empty();
    }
  }

  private Optional<Integer> resolveEmployeeIdByName(String normalizedLower, String userId, String ownerNhanVienId, String role) {
    Object lookup = hrm.lookup(userId, ownerNhanVienId, role, "nhanvien");
    if (!(lookup instanceof List)) return Optional.empty();

    String candidateText = stripTrailingQuestionWords(normalizedLower);
    if (candidateText.isBlank()) return Optional.empty();

    Integer bestId = null;
    int bestScore = 0;
    for (Object row : (List<?>) lookup) {
      if (!(row instanceof Map)) continue;
      Object nameObj = ((Map<?, ?>) row).get("name");
      Object idObj = ((Map<?, ?>) row).get("id");
      if (nameObj == null || idObj == null) continue;
      String nameNorm = normalize(String.valueOf(nameObj));
      if (nameNorm.isBlank()) continue;

      boolean matched = candidateText.contains(nameNorm) || nameNorm.contains(candidateText);
      if (!matched) continue;

      int score = Math.min(nameNorm.length(), candidateText.length());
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

  private static String stripTrailingQuestionWords(String s) {
    if (s == null) return "";
    String out = s.trim().replaceAll("^cua\\s+", "");
    out = out.replaceAll("\\b(la|bao nhieu|la bao nhieu|o dau|khi nao|the nao|luong|bang luong|ngay cong|hop dong|cong tac|qua trinh cong tac|thang|nam|quy).*$", "");
    out = out.replaceAll("\\s+", " ").trim();
    return out.trim();
  }

  private static Intent detectIntent(String normalizedLower) {
    if (containsAny(normalizedLower, "luong", "bang luong", "thu nhap", "payroll")) return Intent.PAYROLL;
    if (containsAny(normalizedLower, "ngay cong", "thoi gian lam viec", "work time")) return Intent.WORK_TIME;
    if (containsAny(normalizedLower, "hop dong", "contract")) return Intent.CONTRACT;
    if (containsAny(normalizedLower, "qua trinh cong tac", "thang chuc", "work history")) return Intent.WORK_HISTORY;
    if (containsAny(normalizedLower, "cong tac", "lich cong tac", "business trip", "trip")) return Intent.BUSINESS_TRIP;
    if (containsAny(normalizedLower, "phu cap", "allowance")) return Intent.ALLOWANCE;
    if (containsAny(normalizedLower, "khoan tru", "deduction")) return Intent.DEDUCTION;
    if (containsAny(normalizedLower, "khen thuong", "reward")) return Intent.REWARD;
    if (containsAny(normalizedLower, "ho so", "thong tin", "profile", "nhan vien")) return Intent.PROFILE;
    return Intent.UNKNOWN;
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
    if (!m.find()) return Optional.empty();
    try {
      return Optional.of(Integer.parseInt(m.group(1)));
    } catch (NumberFormatException ignore) {
      return Optional.empty();
    }
  }

  private static TimeQuery parseTimeQuery(String raw) {
    String n = normalize(raw);
    YearMonth now = YearMonth.now();

    Matcher qExplicit = Pattern.compile("(?i)q([1-4])\\s*/\\s*(20\\d{2})").matcher(n);
    if (qExplicit.find()) {
      int q = Integer.parseInt(qExplicit.group(1));
      int y = Integer.parseInt(qExplicit.group(2));
      int startMonth = (q - 1) * 3 + 1;
      return TimeQuery.range(YearMonth.of(y, startMonth), YearMonth.of(y, startMonth + 2));
    }

    Matcher qVn = Pattern.compile("(?i)quy\\s*([1-4])\\s*(?:nam)?\\s*(20\\d{2})").matcher(n);
    if (qVn.find()) {
      int q = Integer.parseInt(qVn.group(1));
      int y = Integer.parseInt(qVn.group(2));
      int startMonth = (q - 1) * 3 + 1;
      return TimeQuery.range(YearMonth.of(y, startMonth), YearMonth.of(y, startMonth + 2));
    }

    if (containsAny(n, "quy nay", "this quarter")) {
      int q = ((now.getMonthValue() - 1) / 3) + 1;
      int startMonth = (q - 1) * 3 + 1;
      return TimeQuery.range(YearMonth.of(now.getYear(), startMonth), YearMonth.of(now.getYear(), startMonth + 2));
    }
    if (containsAny(n, "quy truoc", "last quarter")) {
      YearMonth ref = now.minusMonths(3);
      int q = ((ref.getMonthValue() - 1) / 3) + 1;
      int startMonth = (q - 1) * 3 + 1;
      return TimeQuery.range(YearMonth.of(ref.getYear(), startMonth), YearMonth.of(ref.getYear(), startMonth + 2));
    }
    if (containsAny(n, "thang nay", "this month")) return TimeQuery.month(now);
    if (containsAny(n, "thang truoc", "last month")) return TimeQuery.month(now.minusMonths(1));
    if (containsAny(n, "nam nay", "this year")) return TimeQuery.year(now.getYear());
    if (containsAny(n, "nam truoc", "last year")) return TimeQuery.year(now.getYear() - 1);

    Optional<YearMonth> ym = parseYearMonth(raw);
    if (ym.isPresent()) return TimeQuery.month(ym.get());
    Optional<Integer> year = parseYear(raw);
    if (year.isPresent()) return TimeQuery.year(year.get());
    return TimeQuery.none();
  }

  private static Object filterPayrollByTime(Map payrollPage, TimeQuery tq) {
    if (payrollPage == null) return Map.of();
    if (tq == null || !tq.hasFilter()) return payrollPage;
    Object contentObj = payrollPage.get("content");
    if (!(contentObj instanceof List)) return payrollPage;
    List<Object> filtered = new ArrayList<>();
    for (Object it : (List<?>) contentObj) {
      if (!(it instanceof Map)) continue;
      Object dtObj = ((Map<?, ?>) it).get("ngayThanhToan");
      if (dtObj == null) continue;
      LocalDateTime dt = tryParseLocalDateTime(String.valueOf(dtObj)).orElse(null);
      if (dt != null && tq.matches(YearMonth.from(dt), dt.getYear())) filtered.add(it);
    }
    Map<String, Object> copy = new LinkedHashMap<>(payrollPage);
    copy.put("content", filtered);
    return copy;
  }

  private static Object filterWorkTimeByTime(Map workTimePage, TimeQuery tq) {
    if (workTimePage == null) return Map.of();
    if (tq == null || !tq.hasFilter()) return workTimePage;
    Object contentObj = workTimePage.get("content");
    if (!(contentObj instanceof List)) return workTimePage;
    List<Object> filtered = new ArrayList<>();
    for (Object it : (List<?>) contentObj) {
      if (!(it instanceof Map)) continue;
      Object tnObj = ((Map<?, ?>) it).get("thangNam");
      if (tnObj == null) continue;
      YearMonth rowYm = tryParseThangNam(String.valueOf(tnObj)).orElse(null);
      if (rowYm != null && tq.matches(rowYm, rowYm.getYear())) filtered.add(it);
    }
    Map<String, Object> copy = new LinkedHashMap<>(workTimePage);
    copy.put("content", filtered);
    return copy;
  }

  private static Object filterTripsByTime(Map tripsPage, TimeQuery tq) {
    if (tripsPage == null) return Map.of();
    if (tq == null || !tq.hasFilter()) return tripsPage;
    Object contentObj = tripsPage.get("content");
    if (!(contentObj instanceof List)) return tripsPage;
    List<Object> filtered = new ArrayList<>();
    for (Object it : (List<?>) contentObj) {
      if (!(it instanceof Map)) continue;
      Object dtObj = ((Map<?, ?>) it).get("ngayKetThuc");
      if (dtObj == null) dtObj = ((Map<?, ?>) it).get("ngayBatDau");
      if (dtObj == null) continue;
      LocalDateTime dt = tryParseLocalDateTime(String.valueOf(dtObj)).orElse(null);
      if (dt != null && tq.matches(YearMonth.from(dt), dt.getYear())) filtered.add(it);
    }
    Map<String, Object> copy = new LinkedHashMap<>(tripsPage);
    copy.put("content", filtered);
    return copy;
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

  private static Optional<YearMonth> tryParseThangNam(String thangNam) {
    if (thangNam == null) return Optional.empty();
    Matcher m = Pattern.compile("(?<!\\d)(\\d{1,2})\\s*/\\s*(\\d{4})(?!\\d)").matcher(thangNam.trim());
    if (!m.find()) return Optional.empty();
    int mm = Integer.parseInt(m.group(1));
    int yy = Integer.parseInt(m.group(2));
    if (mm < 1 || mm > 12) return Optional.empty();
    return Optional.of(YearMonth.of(yy, mm));
  }

  private enum Intent {
    PAYROLL, WORK_TIME, CONTRACT, WORK_HISTORY, BUSINESS_TRIP, ALLOWANCE, DEDUCTION, REWARD, PROFILE, UNKNOWN
  }

  private static final class MemoryHint {
    private final Integer employeeId;
    private final TimeQuery time;
    private final Intent intent;

    private MemoryHint(Integer employeeId, TimeQuery time, Intent intent) {
      this.employeeId = employeeId;
      this.time = time;
      this.intent = intent;
    }
  }

  private static final class TimeQuery {
    private final YearMonth month;
    private final Integer year;
    private final YearMonth fromMonth;
    private final YearMonth toMonth;

    private TimeQuery(YearMonth month, Integer year, YearMonth fromMonth, YearMonth toMonth) {
      this.month = month;
      this.year = year;
      this.fromMonth = fromMonth;
      this.toMonth = toMonth;
    }

    static TimeQuery none() { return new TimeQuery(null, null, null, null); }
    static TimeQuery month(YearMonth month) { return new TimeQuery(month, null, null, null); }
    static TimeQuery year(Integer year) { return new TimeQuery(null, year, null, null); }
    static TimeQuery range(YearMonth fromMonth, YearMonth toMonth) { return new TimeQuery(null, null, fromMonth, toMonth); }

    boolean hasFilter() { return month != null || year != null || (fromMonth != null && toMonth != null); }

    boolean matches(YearMonth candidateMonth, int candidateYear) {
      if (month != null) return month.equals(candidateMonth);
      if (year != null) return year == candidateYear;
      if (fromMonth != null && toMonth != null) {
        return !candidateMonth.isBefore(fromMonth) && !candidateMonth.isAfter(toMonth);
      }
      return true;
    }
  }
}

