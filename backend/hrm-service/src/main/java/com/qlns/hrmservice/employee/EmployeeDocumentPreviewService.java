package com.qlns.hrmservice.employee;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qlns.hrmservice.ai.OpenAiCompatibleDocumentClient;
import com.qlns.hrmservice.ai.OpenAiCompatibleDocumentClient.AiResult;
import com.qlns.hrmservice.ai.OpenAiCompatibleDocumentClient.ImagePayload;
import com.qlns.hrmservice.web.BadRequestException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.imageio.ImageIO;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.ImageType;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class EmployeeDocumentPreviewService {
  private static final Pattern EMAIL_PATTERN = Pattern.compile("[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}", Pattern.CASE_INSENSITIVE);
  private static final Pattern PHONE_PATTERN = Pattern.compile("(?<!\\d)(0\\d{8,10})(?!\\d)");
  private static final Pattern CCCD_PATTERN = Pattern.compile("(?<!\\d)(\\d{9}|\\d{12})(?!\\d)");
  private static final Pattern DATE_PATTERN = Pattern.compile("(?<!\\d)(\\d{1,2})[/-](\\d{1,2})[/-](\\d{4})(?!\\d)");
  private static final Pattern ISO_DATE_PATTERN = Pattern.compile("(?<!\\d)(\\d{4})-(\\d{2})-(\\d{2})(?!\\d)");
  private static final Map<String, Map<String, String>> LOOKUP_ALIASES = buildLookupAliases();

  private final OpenAiCompatibleDocumentClient aiClient;
  private final JdbcTemplate jdbc;
  private final ObjectMapper objectMapper;

  public EmployeeDocumentPreviewService(
      OpenAiCompatibleDocumentClient aiClient,
      JdbcTemplate jdbc,
      ObjectMapper objectMapper
  ) {
    this.aiClient = aiClient;
    this.jdbc = jdbc;
    this.objectMapper = objectMapper;
  }

  public EmployeeDocumentPreviewResponse preview(String text, MultipartFile file) {
    String trimmedText = text == null ? "" : text.trim();
    boolean hasText = !trimmedText.isBlank();
    boolean hasFile = file != null && !file.isEmpty();
    if (!hasText && !hasFile) {
      throw new BadRequestException("Hay nhap noi dung ho so hoac tai len tep truoc khi phan tich");
    }

    List<String> warnings = new ArrayList<>();
    String sourceType = hasFile ? resolveSourceType(file.getContentType(), file.getOriginalFilename()) : "TEXT";
    String rawText = hasText ? trimmedText : "";
    Map<String, Object> extracted = new LinkedHashMap<>();
    boolean aiUsed = false;
    String providerMessage = null;

    if (hasFile && isImageFile(file)) {
      AiResult aiResult = runImageAi(file, warnings);
      if (aiResult.isSuccess()) {
        aiUsed = true;
        providerMessage = "AI parsed image successfully.";
        extracted = parseJsonObject(aiResult.getContent(), warnings);
      } else {
        providerMessage = aiResult.getMessage();
        warnings.add("AI khong phan tich duoc anh. Hay nhap them van ban mo ta hoac su dung anh ro hon.");
      }
    } else if (hasFile && isPdfFile(file)) {
      PdfPreviewResult pdfResult = previewPdf(file, warnings);
      rawText = pdfResult.rawText;
      sourceType = pdfResult.sourceType;
      aiUsed = pdfResult.aiUsed;
      providerMessage = pdfResult.providerMessage;
      extracted = pdfResult.extracted;
    } else {
      if (hasFile) {
        rawText = extractTextFromFile(file);
        sourceType = resolveSourceType(file.getContentType(), file.getOriginalFilename());
      }
      AiResult aiResult = runTextAi(rawText, warnings);
      if (aiResult.isSuccess()) {
        aiUsed = true;
        providerMessage = "AI parsed document successfully.";
        extracted = parseJsonObject(aiResult.getContent(), warnings);
      } else {
        providerMessage = aiResult.getMessage();
      }
      if (extracted.isEmpty()) {
        extracted = heuristicExtract(rawText, warnings);
      }
    }

    EmployeePreviewPayload payload = toPayload(extracted, warnings);
    if (payload.isEmpty()) {
      warnings.add("Chua doc duoc truong nao ro rang. Hay kiem tra lai tep ho so hoac bo sung van ban.");
    }
    return new EmployeeDocumentPreviewResponse(
        payload,
        deduplicate(warnings),
        safePreview(rawText, extracted),
        sourceType,
        aiUsed,
        providerMessage,
        buildResolvedLabels(payload),
        buildExtractedFields(payload),
        buildMissingFields(payload)
    );
  }

  private AiResult runImageAi(MultipartFile file, List<String> warnings) {
    try {
      return aiClient.extractEmployeePreviewFromImage(
          systemPrompt(),
          imagePrompt(),
          defaultString(file.getContentType(), "image/jpeg"),
          file.getBytes()
      );
    } catch (IOException e) {
      warnings.add("Khong doc duoc tep anh de gui cho AI.");
      return OpenAiCompatibleDocumentClient.AiResult.error("Cannot read image file.");
    }
  }

  private AiResult runTextAi(String rawText, List<String> warnings) {
    if (rawText == null || rawText.isBlank()) {
      warnings.add("Khong co van ban de AI phan tich.");
      return AiResult.error("No text to parse.");
    }
    return aiClient.extractEmployeePreview(systemPrompt(), textPrompt(), rawText);
  }

  private String extractTextFromFile(MultipartFile file) {
    String contentType = defaultString(file.getContentType(), "");
    String name = normalize(defaultString(file.getOriginalFilename(), ""));
    if (contentType.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".csv") || name.endsWith(".md")) {
      try {
        return new String(file.getBytes(), StandardCharsets.UTF_8);
      } catch (IOException e) {
        throw new BadRequestException("Khong doc duoc tep van ban");
      }
    }
    if (contentType.equalsIgnoreCase("application/pdf") || name.endsWith(".pdf")) {
      throw new BadRequestException("Tep PDF duoc xu ly theo luong rieng, khong doc qua helper van ban chung.");
    }
    throw new BadRequestException("Hien tai chi ho tro anh, PDF va tep van ban (.txt, .csv, .md)");
  }

  private PdfPreviewResult previewPdf(MultipartFile file, List<String> warnings) {
    try (PDDocument document = PDDocument.load(file.getBytes())) {
      PDFTextStripper stripper = new PDFTextStripper();
      stripper.setSortByPosition(true);
      String text = stripper.getText(document);
      if (text != null && !text.isBlank()) {
        AiResult aiResult = runTextAi(text, warnings);
        Map<String, Object> extracted = aiResult.isSuccess()
            ? parseJsonObject(aiResult.getContent(), warnings)
            : Map.of();
        if (extracted.isEmpty()) {
          extracted = heuristicExtract(text, warnings);
        }
        return new PdfPreviewResult(text, "PDF", aiResult.isSuccess(), aiResult.getMessage(), extracted);
      }

      warnings.add("PDF khong co lop text. He thong dang thu doc PDF scan bang AI vision.");
      AiResult imageAiResult = runPdfVisionAi(document, warnings);
      if (imageAiResult.isSuccess()) {
        Map<String, Object> extracted = parseJsonObject(imageAiResult.getContent(), warnings);
        return new PdfPreviewResult("(PDF scan da duoc render thanh anh de AI doc)", "PDF_SCAN", true, "AI parsed scanned PDF via rendered pages.", extracted);
      }
      warnings.add("AI khong doc duoc PDF scan mot cach ro rang.");
      return new PdfPreviewResult("", "PDF_SCAN", false, imageAiResult.getMessage(), Map.of());
    } catch (BadRequestException ex) {
      throw ex;
    } catch (IOException e) {
      throw new BadRequestException("Khong doc duoc tep PDF");
    }
  }

  private AiResult runPdfVisionAi(PDDocument document, List<String> warnings) {
    try {
      PDFRenderer renderer = new PDFRenderer(document);
      List<ImagePayload> images = new ArrayList<>();
      int pageCount = Math.min(document.getNumberOfPages(), 3);
      for (int page = 0; page < pageCount; page++) {
        BufferedImage image = renderer.renderImageWithDPI(page, 170, ImageType.RGB);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "png", output);
        images.add(new ImagePayload("image/png", output.toByteArray()));
      }
      if (images.isEmpty()) {
        return OpenAiCompatibleDocumentClient.AiResult.error("PDF has no renderable pages.");
      }
      return aiClient.extractEmployeePreviewFromImages(
          systemPrompt(),
          pdfScanPrompt(pageCount),
          images
      );
    } catch (IOException e) {
      warnings.add("Khong render duoc trang PDF thanh anh de AI doc.");
      return OpenAiCompatibleDocumentClient.AiResult.error("Cannot render PDF pages.");
    }
  }

  private Map<String, Object> parseJsonObject(String content, List<String> warnings) {
    String json = extractJson(content);
    if (json.isBlank()) return Map.of();
    try {
      return objectMapper.readValue(json, new TypeReference<Map<String, Object>>() {});
    } catch (Exception e) {
      warnings.add("AI da tra ve noi dung nhung khong dung dinh dang JSON.");
      return Map.of();
    }
  }

  private Map<String, Object> heuristicExtract(String rawText, List<String> warnings) {
    Map<String, Object> out = new LinkedHashMap<>();
    if (rawText == null || rawText.isBlank()) return out;
    String[] lines = rawText.split("\\r?\\n");
    for (String line : lines) {
      String normalizedLine = normalize(line);
      if (!out.containsKey("tenNv") && (normalizedLine.contains("ho ten") || normalizedLine.contains("ten nhan vien") || normalizedLine.contains("full name") || normalizedLine.contains("employee name") || normalizedLine.equals("name"))) {
        valueAfterColon(line).ifPresent(v -> out.put("tenNv", v));
      }
      if (!out.containsKey("noiSinh") && (normalizedLine.contains("noi sinh") || normalizedLine.contains("place of birth") || normalizedLine.contains("birth place"))) {
        valueAfterColon(line).ifPresent(v -> out.put("noiSinh", v));
      }
      if (!out.containsKey("diaChi") && (normalizedLine.contains("dia chi") || normalizedLine.contains("thuong tru") || normalizedLine.contains("address") || normalizedLine.contains("current address") || normalizedLine.contains("permanent address") || normalizedLine.contains("residence"))) {
        valueAfterColon(line).ifPresent(v -> out.put("diaChi", v));
      }
      if (!out.containsKey("noiCap") && (normalizedLine.contains("noi cap") || normalizedLine.contains("issued by") || normalizedLine.contains("place of issue") || normalizedLine.contains("issuing authority"))) {
        valueAfterColon(line).ifPresent(v -> out.put("noiCap", v));
      }
      if (!out.containsKey("gioiTinh") && (normalizedLine.contains("gioi tinh") || normalizedLine.contains("gender") || normalizedLine.equals("nam") || normalizedLine.equals("nu") || normalizedLine.contains("male") || normalizedLine.contains("female"))) {
        guessGender(line).ifPresent(v -> out.put("gioiTinh", v));
      }
      if (!out.containsKey("phongBan") && (normalizedLine.contains("phong ban") || normalizedLine.contains("department"))) {
        valueAfterColon(line).ifPresent(v -> out.put("phongBan", v));
      }
      if (!out.containsKey("chucVu") && (normalizedLine.contains("chuc vu") || normalizedLine.contains("position") || normalizedLine.contains("job title") || normalizedLine.contains("title"))) {
        valueAfterColon(line).ifPresent(v -> out.put("chucVu", v));
      }
      if (!out.containsKey("trinhDo") && (normalizedLine.contains("trinh do") || normalizedLine.contains("education level") || normalizedLine.contains("education"))) {
        valueAfterColon(line).ifPresent(v -> out.put("trinhDo", v));
      }
      if (!out.containsKey("bangCap") && (normalizedLine.contains("bang cap") || normalizedLine.contains("degree") || normalizedLine.contains("qualification"))) {
        valueAfterColon(line).ifPresent(v -> out.put("bangCap", v));
      }
      if (!out.containsKey("chuyenMon") && (normalizedLine.contains("chuyen mon") || normalizedLine.contains("specialty") || normalizedLine.contains("major") || normalizedLine.contains("profession"))) {
        valueAfterColon(line).ifPresent(v -> out.put("chuyenMon", v));
      }
      if (!out.containsKey("quocTich") && (normalizedLine.contains("quoc tich") || normalizedLine.contains("nationality") || normalizedLine.contains("citizenship"))) {
        valueAfterColon(line).ifPresent(v -> out.put("quocTich", v));
      }
      if (!out.containsKey("tonGiao") && (normalizedLine.contains("ton giao") || normalizedLine.contains("religion") || normalizedLine.contains("belief"))) {
        valueAfterColon(line).ifPresent(v -> out.put("tonGiao", v));
      }
      if (!out.containsKey("danToc") && (normalizedLine.contains("dan toc") || normalizedLine.contains("ethnicity") || normalizedLine.contains("ethnic group"))) {
        valueAfterColon(line).ifPresent(v -> out.put("danToc", v));
      }
    }

    findFirst(EMAIL_PATTERN, rawText).ifPresent(v -> out.put("email", v.toLowerCase(Locale.ROOT)));
    findFirst(PHONE_PATTERN, rawText).ifPresent(v -> out.put("sdt", v));
    findFirst(CCCD_PATTERN, rawText).ifPresent(v -> out.put("cccd", v));
    findDateNear(rawText, "ngay sinh", "date of birth", "birth date", "dob").ifPresent(v -> out.put("ngaySinh", v));
    findDateNear(rawText, "ngay cap", "issue date", "date of issue", "issued on").ifPresent(v -> out.put("ngayCap", v));
    if (!out.containsKey("tenNv")) {
      guessName(rawText).ifPresent(v -> out.put("tenNv", v));
    }
    warnings.add("Da su dung che do trich xuat co ban. Hay kiem tra lai du lieu truoc khi luu.");
    return out;
  }

  private EmployeePreviewPayload toPayload(Map<String, Object> extracted, List<String> warnings) {
    EmployeePreviewPayload payload = new EmployeePreviewPayload();
    payload.tenNv = trimString(extracted.get("tenNv"));
    payload.hinhAnh = trimString(extracted.get("hinhAnh"));
    payload.ngaySinh = normalizeDateString(firstValue(extracted, "ngaySinh", "dateOfBirth"));
    payload.noiSinh = trimString(firstValue(extracted, "noiSinh", "placeOfBirth"));
    payload.gioiTinh = normalizeGender(firstValue(extracted, "gioiTinh", "gender"));
    payload.email = normalizeEmail(trimString(extracted.get("email")));
    payload.sdt = normalizeDigits(trimString(firstValue(extracted, "sdt", "soDienThoai", "phone")));
    payload.cccd = normalizeDigits(trimString(firstValue(extracted, "cccd", "soCccd", "idNumber", "passportNumber")));
    payload.ngayCap = normalizeDateString(firstValue(extracted, "ngayCap", "issueDate"));
    payload.noiCap = trimString(firstValue(extracted, "noiCap", "issuePlace"));
    payload.diaChi = trimString(firstValue(extracted, "diaChi", "address"));

    payload.danTocId = lookupId("dantoc", firstValue(extracted, "danToc", "ethnicity"), warnings);
    payload.trinhDoId = lookupId("trinhdo", firstValue(extracted, "trinhDo", "educationLevel"), warnings);
    payload.phongBanId = lookupId("phongban", firstValue(extracted, "phongBan", "department"), warnings);
    payload.chucVuId = lookupId("chucvu", firstValue(extracted, "chucVu", "position"), warnings);
    payload.bangCapId = lookupId("bangcap", firstValue(extracted, "bangCap", "degree"), warnings);
    payload.chuyenMonId = lookupId("chuyenmon", firstValue(extracted, "chuyenMon", "specialty"), warnings);
    payload.quocTichId = lookupId("quoctich", firstValue(extracted, "quocTich", "nationality"), warnings);
    payload.tonGiaoId = lookupId("tongiao", firstValue(extracted, "tonGiao", "religion"), warnings);
    payload.degrees = parseDegrees(extracted.get("degrees"), warnings);
    if ((payload.degrees == null || payload.degrees.isEmpty()) && payload.bangCapId != null) {
      EmployeePreviewDegree fallbackDegree = new EmployeePreviewDegree();
      fallbackDegree.bangCapId = payload.bangCapId;
      fallbackDegree.chuyenNganh = trimString(firstValue(extracted, "chuyenNganh", "major"));
      fallbackDegree.noiDaoTao = trimString(firstValue(extracted, "noiDaoTao", "school", "university"));
      fallbackDegree.namTotNghiep = parseInteger(firstValue(extracted, "namTotNghiep", "graduationYear"));
      fallbackDegree.xepLoai = trimString(firstValue(extracted, "xepLoai", "classification"));
      fallbackDegree.laBangCapChinh = true;
      payload.degrees = List.of(fallbackDegree);
    }

    collectAiWarnings(extracted).forEach(warnings::add);
    validateField(payload.ngaySinh, "Ngay sinh", warnings);
    validateField(payload.ngayCap, "Ngay cap", warnings);
    if (payload.email != null && !EMAIL_PATTERN.matcher(payload.email).matches()) {
      warnings.add("Email duoc trich xuat chua dung dinh dang.");
    }
    if (payload.sdt != null && (payload.sdt.length() < 9 || payload.sdt.length() > 11)) {
      warnings.add("So dien thoai duoc trich xuat co ve chua hop le.");
    }
    if (payload.cccd != null && !(payload.cccd.length() == 9 || payload.cccd.length() == 12)) {
      warnings.add("So giay to duoc trich xuat co ve chua hop le.");
    }
    return payload;
  }

  private List<EmployeePreviewDegree> parseDegrees(Object rawDegrees, List<String> warnings) {
    if (!(rawDegrees instanceof List)) return List.of();
    List<EmployeePreviewDegree> out = new ArrayList<>();
    for (Object item : (List<?>) rawDegrees) {
      if (!(item instanceof Map)) continue;
      Map<?, ?> row = (Map<?, ?>) item;
      EmployeePreviewDegree degree = new EmployeePreviewDegree();
      degree.bangCapId = lookupId("bangcap", firstMapValue(row, "bangCap", "degree"), warnings);
      degree.chuyenNganh = trimString(firstMapValue(row, "chuyenNganh", "major"));
      degree.noiDaoTao = trimString(firstMapValue(row, "noiDaoTao", "school", "university"));
      degree.namTotNghiep = parseInteger(firstMapValue(row, "namTotNghiep", "graduationYear"));
      degree.xepLoai = trimString(firstMapValue(row, "xepLoai", "classification"));
      degree.laBangCapChinh = parseBoolean(firstMapValue(row, "laBangCapChinh", "primary"));
      if (degree.bangCapId != null || degree.chuyenNganh != null || degree.noiDaoTao != null || degree.namTotNghiep != null || degree.xepLoai != null) {
        out.add(degree);
      }
    }
    if (!out.isEmpty() && out.stream().noneMatch(d -> Boolean.TRUE.equals(d.laBangCapChinh))) {
      out.get(0).laBangCapChinh = true;
    }
    return out;
  }

  private Integer lookupId(String type, Object rawValue, List<String> warnings) {
    String text = trimString(rawValue);
    if (text == null) return null;
    String mappedText = applyLookupAlias(type, text);
    List<Map<String, Object>> rows = jdbc.query(resolveLookupSql(type), (rs, i) -> {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("id", rs.getInt("id"));
      row.put("name", rs.getString("name"));
      return row;
    });
    String wanted = normalize(mappedText);
    for (Map<String, Object> row : rows) {
      if (normalize(String.valueOf(row.get("name"))).equals(wanted)) {
        if (!normalize(text).equals(wanted)) {
          warnings.add("Da map alias \"" + text + "\" -> \"" + mappedText + "\" cho danh muc " + type + ".");
        }
        return (Integer) row.get("id");
      }
    }
    for (Map<String, Object> row : rows) {
      String normalizedName = normalize(String.valueOf(row.get("name")));
      if (normalizedName.contains(wanted) || wanted.contains(normalizedName)) {
        if (!normalize(text).equals(wanted)) {
          warnings.add("Da map alias \"" + text + "\" -> \"" + mappedText + "\" cho danh muc " + type + ".");
        } else {
          warnings.add("Da map gan dung gia tri \"" + text + "\" cho danh muc " + type + ".");
        }
        return (Integer) row.get("id");
      }
    }
    warnings.add("Khong map duoc danh muc " + type + " tu gia tri \"" + text + "\".");
    return null;
  }

  private String resolveLookupSql(String type) {
    if ("dantoc".equals(type)) return "select ID as id, TenDanToc as name from dantoc order by TenDanToc";
    if ("phongban".equals(type)) return "select ID as id, TenPhongBan as name from phongban order by TenPhongBan";
    if ("chucvu".equals(type)) return "select ID as id, TenChucVu as name from chucvu order by TenChucVu";
    if ("bangcap".equals(type)) return "select ID as id, TenBangCap as name from bangcap order by TenBangCap";
    if ("chuyenmon".equals(type)) return "select ID as id, TenChuyenMon as name from chuyenmon order by TenChuyenMon";
    if ("trinhdo".equals(type)) return "select ID as id, TenTrinhDo as name from trinhdo order by TenTrinhDo";
    if ("quoctich".equals(type)) return "select ID as id, TenQuocTich as name from quoctich order by TenQuocTich";
    if ("tongiao".equals(type)) return "select ID as id, TenTonGiao as name from tongiao order by TenTonGiao";
    throw new IllegalArgumentException("Unsupported lookup type");
  }

  private Map<String, String> buildResolvedLabels(EmployeePreviewPayload payload) {
    Map<String, String> labels = new LinkedHashMap<>();
    putLookupLabel(labels, "danToc", "dantoc", payload.danTocId);
    putLookupLabel(labels, "trinhDo", "trinhdo", payload.trinhDoId);
    putLookupLabel(labels, "phongBan", "phongban", payload.phongBanId);
    putLookupLabel(labels, "chucVu", "chucvu", payload.chucVuId);
    putLookupLabel(labels, "bangCap", "bangcap", payload.bangCapId);
    putLookupLabel(labels, "chuyenMon", "chuyenmon", payload.chuyenMonId);
    putLookupLabel(labels, "quocTich", "quoctich", payload.quocTichId);
    putLookupLabel(labels, "tonGiao", "tongiao", payload.tonGiaoId);
    return labels;
  }

  private void putLookupLabel(Map<String, String> labels, String responseKey, String lookupType, Integer id) {
    if (id == null) return;
    List<Map<String, Object>> rows = jdbc.query(resolveLookupSql(lookupType), (rs, i) -> {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("id", rs.getInt("id"));
      row.put("name", rs.getString("name"));
      return row;
    });
    for (Map<String, Object> row : rows) {
      Object rowId = row.get("id");
      if (rowId != null && Integer.valueOf(String.valueOf(rowId)).equals(id)) {
        labels.put(responseKey, String.valueOf(row.get("name")));
        return;
      }
    }
  }

  private List<String> buildExtractedFields(EmployeePreviewPayload payload) {
    List<String> fields = new ArrayList<>();
    if (payload.tenNv != null) fields.add("tenNv");
    if (payload.ngaySinh != null) fields.add("ngaySinh");
    if (payload.noiSinh != null) fields.add("noiSinh");
    if (payload.gioiTinh != null) fields.add("gioiTinh");
    if (payload.email != null) fields.add("email");
    if (payload.sdt != null) fields.add("sdt");
    if (payload.cccd != null) fields.add("cccd");
    if (payload.ngayCap != null) fields.add("ngayCap");
    if (payload.noiCap != null) fields.add("noiCap");
    if (payload.diaChi != null) fields.add("diaChi");
    if (payload.danTocId != null) fields.add("danTocId");
    if (payload.trinhDoId != null) fields.add("trinhDoId");
    if (payload.phongBanId != null) fields.add("phongBanId");
    if (payload.chucVuId != null) fields.add("chucVuId");
    if (payload.bangCapId != null) fields.add("bangCapId");
    if (payload.chuyenMonId != null) fields.add("chuyenMonId");
    if (payload.quocTichId != null) fields.add("quocTichId");
    if (payload.tonGiaoId != null) fields.add("tonGiaoId");
    return fields;
  }

  private List<String> buildMissingFields(EmployeePreviewPayload payload) {
    List<String> fields = new ArrayList<>();
    if (payload.tenNv == null) fields.add("tenNv");
    if (payload.ngaySinh == null) fields.add("ngaySinh");
    if (payload.noiSinh == null) fields.add("noiSinh");
    if (payload.gioiTinh == null) fields.add("gioiTinh");
    if (payload.email == null) fields.add("email");
    if (payload.sdt == null) fields.add("sdt");
    if (payload.cccd == null) fields.add("cccd");
    if (payload.ngayCap == null) fields.add("ngayCap");
    if (payload.noiCap == null) fields.add("noiCap");
    if (payload.diaChi == null) fields.add("diaChi");
    if (payload.danTocId == null) fields.add("danTocId");
    if (payload.trinhDoId == null) fields.add("trinhDoId");
    if (payload.phongBanId == null) fields.add("phongBanId");
    if (payload.chucVuId == null) fields.add("chucVuId");
    if (payload.bangCapId == null) fields.add("bangCapId");
    if (payload.chuyenMonId == null) fields.add("chuyenMonId");
    if (payload.quocTichId == null) fields.add("quocTichId");
    if (payload.tonGiaoId == null) fields.add("tonGiaoId");
    return fields;
  }

  private String systemPrompt() {
    return "Ban la tro ly trich xuat ho so nhan su tu tai lieu tieng Viet hoac tieng Anh. "
        + "Hay tra ve JSON hop le, khong them markdown. "
        + "Chi dien gia tri khi co co so tu tai lieu. Neu khong chac chan, de null va them canh bao vao mang warnings. "
        + "Hieu cac nhan tieng Anh pho bien nhu Full name, Date of birth, Place of birth, Gender, Department, Position, "
        + "Degree, Major, Education, Nationality, Religion, Address, Issue date, Issued by. "
        + "Cac ngay phai theo dinh dang YYYY-MM-DD.";
  }

  private String textPrompt() {
    return "Doc noi dung ho so nhan vien tieng Viet hoac tieng Anh va tra ve JSON voi cac truong: "
        + "tenNv, ngaySinh, noiSinh, gioiTinh, email, sdt, cccd, ngayCap, noiCap, diaChi, "
        + "danToc, trinhDo, phongBan, chucVu, bangCap, chuyenMon, quocTich, tonGiao, "
        + "degrees[] { bangCap, chuyenNganh, noiDaoTao, namTotNghiep, xepLoai, laBangCapChinh }, warnings. "
        + "Neu tai lieu dung nhan tieng Anh thi van phai map ve cac key JSON nay.";
  }

  private String imagePrompt() {
    return "Doc anh ho so nhan vien nay, co the la tieng Viet hoac tieng Anh. Tra ve JSON voi cac truong: "
        + "tenNv, ngaySinh, noiSinh, gioiTinh, email, sdt, cccd, ngayCap, noiCap, diaChi, "
        + "danToc, trinhDo, phongBan, chucVu, bangCap, chuyenMon, quocTich, tonGiao, "
        + "degrees[] { bangCap, chuyenNganh, noiDaoTao, namTotNghiep, xepLoai, laBangCapChinh }, warnings. "
        + "Neu anh mo hoac khong chac chan, de null va ghi canh bao.";
  }

  private String pdfScanPrompt(int pageCount) {
    return "Doc cac anh duoc render tu PDF scan ho so nhan vien tieng Viet hoac tieng Anh (" + pageCount + " trang dau). "
        + "Tra ve JSON voi cac truong: tenNv, ngaySinh, noiSinh, gioiTinh, email, sdt, cccd, ngayCap, noiCap, diaChi, "
        + "danToc, trinhDo, phongBan, chucVu, bangCap, chuyenMon, quocTich, tonGiao, "
        + "degrees[] { bangCap, chuyenNganh, noiDaoTao, namTotNghiep, xepLoai, laBangCapChinh }, warnings. "
        + "Neu khong chac chan thi de null va ghi canh bao.";
  }

  private static String safePreview(String rawText, Map<String, Object> extracted) {
    if (rawText != null && !rawText.isBlank()) {
      return rawText.length() > 1200 ? rawText.substring(0, 1200) : rawText;
    }
    if (extracted == null || extracted.isEmpty()) return "";
    try {
      return extracted.toString();
    } catch (Exception e) {
      return "";
    }
  }

  private static boolean isImageFile(MultipartFile file) {
    String contentType = defaultString(file.getContentType(), "");
    String name = normalize(defaultString(file.getOriginalFilename(), ""));
    return contentType.startsWith("image/")
        || name.endsWith(".png")
        || name.endsWith(".jpg")
        || name.endsWith(".jpeg")
        || name.endsWith(".webp");
  }

  private static boolean isPdfFile(MultipartFile file) {
    String contentType = defaultString(file.getContentType(), "");
    String name = normalize(defaultString(file.getOriginalFilename(), ""));
    return contentType.equalsIgnoreCase("application/pdf") || name.endsWith(".pdf");
  }

  private static String resolveSourceType(String contentType, String fileName) {
    String type = defaultString(contentType, "").toLowerCase(Locale.ROOT);
    String name = defaultString(fileName, "").toLowerCase(Locale.ROOT);
    if (type.startsWith("image/") || name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".webp")) {
      return "IMAGE";
    }
    if (type.equals("application/pdf") || name.endsWith(".pdf")) {
      return "PDF";
    }
    if (type.startsWith("text/") || name.endsWith(".txt") || name.endsWith(".csv") || name.endsWith(".md")) {
      return "TEXT_FILE";
    }
    return "TEXT";
  }

  private static Optional<String> findFirst(Pattern pattern, String rawText) {
    if (rawText == null) return Optional.empty();
    Matcher matcher = pattern.matcher(rawText);
    return matcher.find() ? Optional.of(matcher.group(1) != null ? matcher.group(1) : matcher.group()) : Optional.empty();
  }

  private static Optional<String> findDateNear(String rawText, String... keywords) {
    if (rawText == null) return Optional.empty();
    String normalizedText = normalize(rawText);
    for (String keyword : keywords) {
      int index = normalizedText.indexOf(normalize(keyword));
      if (index >= 0) {
        int from = Math.max(0, index);
        int to = Math.min(rawText.length(), index + 80);
        String chunk = rawText.substring(from, to);
        Optional<String> found = findDate(chunk);
        if (found.isPresent()) return found;
      }
    }
    return findDate(rawText);
  }

  private static Optional<String> findDate(String text) {
    Matcher isoMatcher = ISO_DATE_PATTERN.matcher(text);
    if (isoMatcher.find()) {
      return Optional.of(isoMatcher.group(1) + "-" + isoMatcher.group(2) + "-" + isoMatcher.group(3));
    }
    Matcher dateMatcher = DATE_PATTERN.matcher(text);
    if (dateMatcher.find()) {
      int dd = Integer.parseInt(dateMatcher.group(1));
      int mm = Integer.parseInt(dateMatcher.group(2));
      int yyyy = Integer.parseInt(dateMatcher.group(3));
      return Optional.of(String.format("%04d-%02d-%02d", yyyy, mm, dd));
    }
    return Optional.empty();
  }

  private static Optional<String> valueAfterColon(String line) {
    if (line == null) return Optional.empty();
    int colonIndex = line.indexOf(':');
    if (colonIndex < 0 || colonIndex + 1 >= line.length()) return Optional.empty();
    String value = line.substring(colonIndex + 1).trim();
    return value.isEmpty() ? Optional.empty() : Optional.of(value);
  }

  private static Optional<String> guessGender(String text) {
    String normalized = normalize(text);
    if (normalized.contains("female")) return Optional.of("Nu");
    if (normalized.contains("male")) return Optional.of("Nam");
    if (normalized.contains("other")) return Optional.of("Khac");
    if (normalized.contains("nu")) return Optional.of("Nu");
    if (normalized.contains("nam")) return Optional.of("Nam");
    if (normalized.contains("khac")) return Optional.of("Khac");
    return Optional.empty();
  }

  private static Optional<String> guessName(String rawText) {
    if (rawText == null) return Optional.empty();
    String[] lines = rawText.split("\\r?\\n");
    for (String line : lines) {
      String trimmed = line.trim();
      if (trimmed.length() < 6 || trimmed.length() > 80) continue;
      if (!trimmed.matches("[\\p{L} .'-]+")) continue;
      String normalized = normalize(trimmed);
      if (normalized.contains("cong hoa") || normalized.contains("so yeu ly lich") || normalized.contains("curriculum vitae") || normalized.contains("resume")) continue;
      return Optional.of(trimmed);
    }
    return Optional.empty();
  }

  private static String normalizeDateString(Object rawValue) {
    String value = trimString(rawValue);
    if (value == null) return null;
    Optional<String> date = findDate(value);
    return date.orElse(null);
  }

  private static String normalizeGender(Object rawValue) {
    String value = trimString(rawValue);
    if (value == null) return null;
    String normalized = normalize(value);
    if (normalized.contains("female")) return "Nu";
    if (normalized.contains("male")) return "Nam";
    if (normalized.contains("other")) return "Khac";
    if (normalized.contains("nu")) return "Nu";
    if (normalized.contains("nam")) return "Nam";
    if (normalized.contains("khac")) return "Khac";
    return value;
  }

  private static String normalizeEmail(String value) {
    return value == null ? null : value.trim().toLowerCase(Locale.ROOT);
  }

  private static String normalizeDigits(String value) {
    return value == null ? null : value.replaceAll("\\D", "");
  }

  private static String trimString(Object value) {
    if (value == null) return null;
    String text = String.valueOf(value).trim();
    return text.isEmpty() || "null".equalsIgnoreCase(text) ? null : text;
  }

  private static Object firstValue(Map<String, Object> source, String... keys) {
    for (String key : keys) {
      if (source.containsKey(key) && source.get(key) != null) {
        return source.get(key);
      }
    }
    return null;
  }

  private static Object firstMapValue(Map<?, ?> source, String... keys) {
    for (String key : keys) {
      if (source.containsKey(key) && source.get(key) != null) {
        return source.get(key);
      }
    }
    return null;
  }

  private static Integer parseInteger(Object value) {
    if (value == null) return null;
    String text = trimString(value);
    if (text == null) return null;
    try {
      String digits = text.replaceAll("[^0-9]", "");
      return digits.isEmpty() ? null : Integer.valueOf(digits);
    } catch (Exception e) {
      return null;
    }
  }

  private static Boolean parseBoolean(Object value) {
    if (value == null) return null;
    if (value instanceof Boolean) return (Boolean) value;
    String text = normalize(String.valueOf(value));
    if (text.equals("true") || text.equals("1") || text.contains("chinh") || text.contains("primary")) return true;
    if (text.equals("false") || text.equals("0")) return false;
    return null;
  }

  private static String extractJson(String content) {
    if (content == null) return "";
    String trimmed = content.trim();
    int start = trimmed.indexOf('{');
    int end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return trimmed.substring(start, end + 1);
    }
    return trimmed;
  }

  private static String normalize(String value) {
    String text = value == null ? "" : value.toLowerCase(Locale.ROOT).trim();
    text = Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    text = text.replace('đ', 'd');
    return text;
  }

  private static void validateField(String value, String label, List<String> warnings) {
    if (value == null) return;
    try {
      LocalDate.parse(value);
    } catch (Exception e) {
      warnings.add(label + " duoc trich xuat nhung chua dung dinh dang YYYY-MM-DD.");
    }
  }

  private static List<String> collectAiWarnings(Map<String, Object> extracted) {
    Object rawWarnings = extracted.get("warnings");
    if (!(rawWarnings instanceof List)) return List.of();
    List<String> out = new ArrayList<>();
    for (Object item : (List<?>) rawWarnings) {
      String text = trimString(item);
      if (text != null) out.add(text);
    }
    return out;
  }

  private static List<String> deduplicate(List<String> warnings) {
    Set<String> unique = new LinkedHashSet<>();
    for (String warning : warnings) {
      String text = trimString(warning);
      if (text != null) unique.add(text);
    }
    return new ArrayList<>(unique);
  }

  private static String defaultString(String value, String defaultValue) {
    return value == null ? defaultValue : value;
  }

  private static String applyLookupAlias(String type, String text) {
    Map<String, String> aliases = LOOKUP_ALIASES.get(type);
    if (aliases == null || aliases.isEmpty()) return text;
    String normalized = normalize(text);
    String direct = aliases.get(normalized);
    if (direct != null) return direct;
    for (Map.Entry<String, String> entry : aliases.entrySet()) {
      if (normalized.contains(entry.getKey())) {
        return entry.getValue();
      }
    }
    return text;
  }

  private static Map<String, Map<String, String>> buildLookupAliases() {
    Map<String, Map<String, String>> all = new LinkedHashMap<>();
    all.put("phongban", aliasMap(
        "human resources", "Phong Nhan su",
        "hr department", "Phong Nhan su",
        "administration and hr", "Phong Hanh chinh Nhan su",
        "administration & hr", "Phong Hanh chinh Nhan su",
        "admin and hr", "Phong Hanh chinh Nhan su",
        "it department", "Phong IT",
        "information technology", "Phong IT",
        "accounting department", "Phong Ke toan",
        "finance department", "Phong Ke toan",
        "sales department", "Phong ban hang",
        "business department", "Phong Kinh doanh",
        "marketing department", "Phong Marketing",
        "customer service department", "Phong CSKH",
        "administration department", "Phong Hanh chinh",
        "technical department", "Phong Ky thuat",
        "engineering department", "Phong Ky thuat",
        "production department", "Phong San xuat",
        "warehouse department", "Phong Kho van",
        "operations department", "Phong Dieu hanh"
    ));
    all.put("chucvu", aliasMap(
        "general director", "Tong giam doc",
        "chief executive officer", "Tong giam doc",
        "ceo", "Tong giam doc",
        "director", "Giam doc",
        "deputy director", "Pho giam doc",
        "vice director", "Pho giam doc",
        "department manager", "Truong phong",
        "manager", "Truong phong",
        "team leader", "Team lead",
        "specialist", "Chuyen vien",
        "staff", "Nhan vien",
        "employee", "Nhan vien",
        "accountant", "Ke toan",
        "hr executive", "Nhan su",
        "hr specialist", "Nhan su",
        "software engineer", "Lap trinh vien",
        "developer", "Lap trinh vien",
        "programmer", "Lap trinh vien",
        "customer service", "Cham soc khach hang"
    ));
    all.put("bangcap", aliasMap(
        "bachelor of information technology", "Cu nhan Tin hoc",
        "bachelor of it", "Cu nhan Tin hoc",
        "bachelor of computer science", "Cu nhan Tin hoc",
        "bachelor of business administration", "Cu nhan Kinh doanh",
        "bachelor of economics", "Cu nhan Kinh te",
        "bachelor of accounting", "Cu nhan Ke toan",
        "bachelor of marketing", "Cu nhan Marketing",
        "bachelor of human resource management", "Cu nhan Quan tri nhan su",
        "software engineering", "Ky su Cong nghe phan mem",
        "information technology engineer", "Ky su Cong nghe thong tin",
        "master", "Thac si",
        "master degree", "Thac si",
        "phd", "Tien si",
        "doctorate", "Tien si",
        "college", "Cao dang",
        "associate degree", "Cao dang",
        "toeic", "Chung chi TOEIC",
        "ielts", "Chung chi IELTS",
        "mos", "Chung chi MOS"
    ));
    all.put("chuyenmon", aliasMap(
        "human resources", "Hanh chinh nhan su",
        "information technology", "Cong nghe thong tin",
        "software development", "Lap trinh va phat trien phan mem",
        "software engineering", "Lap trinh va phat trien phan mem",
        "accounting", "Tai chinh va ke toan",
        "finance and accounting", "Tai chinh va ke toan",
        "marketing", "Marketing va quang cao",
        "project management", "Quan ly du an",
        "data analysis", "Phan tich du lieu",
        "operations", "Van hanh / Hanh chinh",
        "administration", "Van hanh / Hanh chinh",
        "customer service", "CSKH / Dich vu khach hang"
    ));
    all.put("trinhdo", aliasMap(
        "bachelor", "Dai hoc",
        "university", "Dai hoc",
        "master", "Thac si",
        "doctorate", "Tien si",
        "phd", "Tien si",
        "college", "Cao dang",
        "associate", "Cao dang",
        "high school", "THPT",
        "secondary school", "THCS",
        "vocational", "Trung cap",
        "intermediate", "Trung cap"
    ));
    all.put("quoctich", aliasMap(
        "vietnamese", "Viet Nam",
        "viet nam", "Viet Nam",
        "korean", "Han Quoc",
        "south korea", "Han Quoc",
        "japanese", "Nhat Ban",
        "chinese", "Trung Quoc",
        "american", "My",
        "usa", "My",
        "us", "My",
        "thai", "Thai Lan",
        "laotian", "Lao",
        "cambodian", "Campuchia"
    ));
    all.put("tongiao", aliasMap(
        "buddhism", "Dao Phat",
        "buddhist", "Dao Phat",
        "catholic", "Cong Giao",
        "christian", "Dao Thien Chua",
        "christianity", "Dao Thien Chua",
        "islam", "Hoi Giao",
        "muslim", "Hoi Giao",
        "protestant", "Tin Lanh",
        "none", "Khong",
        "no religion", "Khong"
    ));
    all.put("dantoc", aliasMap(
        "kinh", "Kinh",
        "khmer", "Khmer",
        "tay", "Tay",
        "muong", "Muong",
        "nung", "Nung",
        "dao", "Dao",
        "ede", "E De",
        "gia rai", "Gia Rai",
        "jarai", "Gia Rai",
        "caucasian", "Nuoc ngoai",
        "asian", "Nuoc ngoai",
        "black", "Nuoc ngoai",
        "african", "Nuoc ngoai",
        "hispanic", "Nuoc ngoai",
        "latino", "Nuoc ngoai",
        "latina", "Nuoc ngoai",
        "latinx", "Nuoc ngoai",
        "mixed", "Nuoc ngoai",
        "multiracial", "Nuoc ngoai",
        "foreign", "Nuoc ngoai",
        "international", "Nuoc ngoai"
    ));
    return all;
  }

  private static Map<String, String> aliasMap(String... pairs) {
    Map<String, String> out = new LinkedHashMap<>();
    for (int i = 0; i + 1 < pairs.length; i += 2) {
      out.put(normalize(pairs[i]), pairs[i + 1]);
    }
    return out;
  }

  public static class EmployeeDocumentPreviewResponse {
    public EmployeePreviewPayload payload;
    public List<String> warnings;
    public String sourcePreview;
    public String sourceType;
    public boolean aiUsed;
    public String providerMessage;
    public Map<String, String> resolvedLabels;
    public List<String> extractedFields;
    public List<String> missingFields;

    public EmployeeDocumentPreviewResponse(
        EmployeePreviewPayload payload,
        List<String> warnings,
        String sourcePreview,
        String sourceType,
        boolean aiUsed,
        String providerMessage,
        Map<String, String> resolvedLabels,
        List<String> extractedFields,
        List<String> missingFields
    ) {
      this.payload = payload;
      this.warnings = warnings;
      this.sourcePreview = sourcePreview;
      this.sourceType = sourceType;
      this.aiUsed = aiUsed;
      this.providerMessage = providerMessage;
      this.resolvedLabels = resolvedLabels;
      this.extractedFields = extractedFields;
      this.missingFields = missingFields;
    }
  }

  public static class EmployeePreviewPayload {
    public String tenNv;
    public String hinhAnh;
    public String ngaySinh;
    public String noiSinh;
    public String gioiTinh;
    public String email;
    public String sdt;
    public String cccd;
    public String ngayCap;
    public String noiCap;
    public String diaChi;
    public Integer danTocId;
    public Integer trinhDoId;
    public Integer phongBanId;
    public Integer chucVuId;
    public Integer bangCapId;
    public Integer chuyenMonId;
    public Integer quocTichId;
    public Integer tonGiaoId;
    public List<EmployeePreviewDegree> degrees = List.of();

    public boolean isEmpty() {
      return tenNv == null
          && ngaySinh == null
          && noiSinh == null
          && gioiTinh == null
          && email == null
          && sdt == null
          && cccd == null
          && ngayCap == null
          && noiCap == null
          && diaChi == null
          && danTocId == null
          && trinhDoId == null
          && phongBanId == null
          && chucVuId == null
          && bangCapId == null
          && chuyenMonId == null
          && quocTichId == null
          && tonGiaoId == null
          && (degrees == null || degrees.isEmpty());
    }
  }

  public static class EmployeePreviewDegree {
    public Integer bangCapId;
    public String chuyenNganh;
    public String noiDaoTao;
    public Integer namTotNghiep;
    public String xepLoai;
    public Boolean laBangCapChinh;
  }

  private static class PdfPreviewResult {
    private final String rawText;
    private final String sourceType;
    private final boolean aiUsed;
    private final String providerMessage;
    private final Map<String, Object> extracted;

    private PdfPreviewResult(String rawText, String sourceType, boolean aiUsed, String providerMessage, Map<String, Object> extracted) {
      this.rawText = rawText;
      this.sourceType = sourceType;
      this.aiUsed = aiUsed;
      this.providerMessage = providerMessage;
      this.extracted = extracted;
    }
  }
}
