package com.qlns.hrmservice.payroll;

import com.qlns.hrmservice.security.HrmAccess;
import com.qlns.hrmservice.web.ConflictException;
import com.qlns.hrmservice.web.NotFoundException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotEmpty;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/payroll")
public class PayrollController {
  private final PayrollRepository repo;
  private final PayrollItemRepository itemRepo;
  private final JdbcTemplate jdbc;
  private final PayrollRecalculationService recalculationService;

  public PayrollController(
      PayrollRepository repo,
      PayrollItemRepository itemRepo,
      JdbcTemplate jdbc,
      PayrollRecalculationService recalculationService
  ) {
    this.repo = repo;
    this.itemRepo = itemRepo;
    this.jdbc = jdbc;
    this.recalculationService = recalculationService;
  }

  @GetMapping
  public Page<PayrollDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "paymentMethod", required = false) String paymentMethod,
      @RequestParam(value = "paidFrom", required = false) String paidFrom,
      @RequestParam(value = "paidTo", required = false) String paidTo,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    Integer scopedEmployeeId = HrmAccess.scopedEmployeeId(role, nhanVienIdHeader, employeeId);
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    Page<PayrollEntity> payrollPage = repo.search(keyword, scopedEmployeeId, paymentMethod, parseDateTime(paidFrom), parseDateTime(paidTo), pageable);
    Map<Integer, List<PayrollItemEntity>> itemsByPayrollId = loadItemsByPayrollIds(
        payrollPage.getContent().stream().map(PayrollEntity::getId).collect(Collectors.toList())
    );
    return payrollPage.map(p -> toPayrollDto(p, itemsByPayrollId.getOrDefault(p.getId(), List.of())));
  }

  private LocalDateTime parseDateTime(String value) {
    if (value == null || value.isBlank()) return null;
    return LocalDateTime.parse(value.trim());
  }

  @GetMapping("/{id}")
  public PayrollDto detail(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    PayrollEntity p = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay bang luong"));
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, p.getNhanVienId());
    return toPayrollDto(p, itemRepo.findByLuongIdOrderByIdAsc(id));
  }

  @PostMapping("/recalculate")
  @Transactional
  public ResponseEntity<?> recalculate(
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    recalculationService.recalculateAll(employeeId);
    return ResponseEntity.noContent().build();
  }

  @GetMapping("/effective-position")
  public EffectivePositionDto effectivePosition(
      @RequestParam("nhanVienId") Integer nhanVienId,
      @RequestParam("thoiGianLamViecId") Integer thoiGianLamViecId,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, nhanVienId);
    WorkTimeInfo workTime = getWorkTimeOrThrow(thoiGianLamViecId);
    if (!nhanVienId.equals(workTime.nhanVienId)) {
      throw new NotFoundException("Thoi gian lam viec khong thuoc nhan vien da chon");
    }
    Integer chucVuId = getEffectivePositionOrThrow(nhanVienId, workTime.thang);
    String tenChucVu = getStringOrThrow("select TenChucVu from chucvu where ID = ?", chucVuId, "Khong tim thay chuc vu");
    EffectivePositionDto dto = new EffectivePositionDto();
    dto.chucVuId = chucVuId;
    dto.tenChucVu = tenChucVu;
    return dto;
  }

  @PostMapping
  @Transactional
  public ResponseEntity<PayrollDto> create(
      @Valid @RequestBody UpsertPayrollRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    validateUniquePayroll(req.nhanVienId, req.thoiGianLamViecId, null);
    PayrollEntity p = new PayrollEntity();
    List<ResolvedPayrollItem> resolvedItems = apply(p, req);
    PayrollEntity saved = repo.save(p);
    saveItems(saved.getId(), resolvedItems);
    return ResponseEntity.status(HttpStatus.CREATED)
        .body(toPayrollDto(saved, itemRepo.findByLuongIdOrderByIdAsc(saved.getId())));
  }

  @PutMapping("/{id}")
  @Transactional
  public PayrollDto update(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpsertPayrollRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    validateUniquePayroll(req.nhanVienId, req.thoiGianLamViecId, id);
    PayrollEntity p = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay bang luong"));
    List<ResolvedPayrollItem> resolvedItems = apply(p, req);
    PayrollEntity saved = repo.save(p);
    itemRepo.deleteByLuongId(saved.getId());
    saveItems(saved.getId(), resolvedItems);
    return toPayrollDto(saved, itemRepo.findByLuongIdOrderByIdAsc(saved.getId()));
  }

  @DeleteMapping("/{id}")
  @Transactional
  public ResponseEntity<?> delete(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    if (!repo.existsById(id)) {
      throw new NotFoundException("Khong tim thay bang luong");
    }
    itemRepo.deleteByLuongId(id);
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private List<ResolvedPayrollItem> apply(PayrollEntity p, UpsertPayrollRequest req) {
    p.setNhanVienId(req.nhanVienId);
    p.setChucVuId(req.chucVuId);
    p.setThoiGianLamViecId(req.thoiGianLamViecId);
    p.setNgayThanhToan(req.ngayThanhToan);
    p.setPhuongThucThanhToan(req.phuongThucThanhToan);

    Integer baseSalary = getIntOrThrow(
        "select LuongCoBan from chucvu where ID = ?",
        req.chucVuId,
        "Khong tim thay luong co ban cua chuc vu"
    );
    Double soNgayCongThuong = getDoubleOrThrow(
        "select SoNgayCongTinhLuong from thoigianlamviec where ID = ?",
        req.thoiGianLamViecId,
        "Khong tim thay so ngay cong"
    );
    Double soNgayTangCa = getDoubleOrThrow(
        "select TongNgayTangCaDaDuyet from thoigianlamviec where ID = ?",
        req.thoiGianLamViecId,
        "Khong tim thay so ngay tang ca"
    );
    p.setLuongCoBanId(resolveLuongCoBanId(baseSalary, p.getLuongCoBanId()));

    List<ResolvedPayrollItem> resolvedItems = resolveItems(req.items);
    Map<PayrollItemType, List<ResolvedPayrollItem>> itemsByType = resolvedItems.stream()
        .collect(Collectors.groupingBy(
            ResolvedPayrollItem::type,
            () -> new EnumMap<>(PayrollItemType.class),
            Collectors.toList()
        ));

    List<ResolvedPayrollItem> allowances = itemsByType.getOrDefault(PayrollItemType.PHU_CAP, List.of());
    List<ResolvedPayrollItem> rewards = itemsByType.getOrDefault(PayrollItemType.KHEN_THUONG, List.of());
    List<ResolvedPayrollItem> deductions = itemsByType.getOrDefault(PayrollItemType.KHOAN_TRU, List.of());

    p.setPhuCapId(firstRefId(allowances));
    p.setKhenThuongId(firstRefId(rewards));
    p.setKhoanTruId(firstRefId(deductions));
    p.setTenPhuCapId(joinNames(allowances));
    p.setLyDoKhenThuongId(joinNames(rewards));
    p.setTenKhoanTruId(joinNames(deductions));

    float luongNgay = (baseSalary == null ? 0f : baseSalary) / 26f;
    float luongCongThuong = luongNgay * (soNgayCongThuong == null ? 0f : soNgayCongThuong.floatValue());
    float luongTangCa = luongNgay * (soNgayTangCa == null ? 0f : soNgayTangCa.floatValue()) * 2f;
    int allowanceTotal = allowances.stream().mapToInt(ResolvedPayrollItem::amount).sum();
    int rewardTotal = rewards.stream().mapToInt(ResolvedPayrollItem::amount).sum();
    int deductionTotal = deductions.stream().mapToInt(ResolvedPayrollItem::amount).sum();
    float total = Math.round(luongCongThuong + luongTangCa) + allowanceTotal + rewardTotal - deductionTotal;
    p.setTongThuNhap(total);

    return resolvedItems;
  }

  private void validateUniquePayroll(Integer nhanVienId, Integer thoiGianLamViecId, Integer payrollId) {
    boolean exists = payrollId == null
        ? repo.existsByNhanVienIdAndThoiGianLamViecId(nhanVienId, thoiGianLamViecId)
        : repo.existsByNhanVienIdAndThoiGianLamViecIdAndIdNot(nhanVienId, thoiGianLamViecId, payrollId);
    if (exists) {
      throw new ConflictException("Nhan vien da co bang luong cho ky cong nay");
    }
  }

  private void saveItems(Integer payrollId, List<ResolvedPayrollItem> resolvedItems) {
    List<PayrollItemEntity> entities = new ArrayList<>();
    for (ResolvedPayrollItem item : resolvedItems) {
      PayrollItemEntity entity = new PayrollItemEntity();
      entity.setLuongId(payrollId);
      entity.setLoai(item.type().name());
      entity.setRefId(item.refId());
      entity.setTenMuc(item.name());
      entity.setSoTien(item.amount());
      entities.add(entity);
    }
    itemRepo.saveAll(entities);
  }

  private Map<Integer, List<PayrollItemEntity>> loadItemsByPayrollIds(Collection<Integer> payrollIds) {
    if (payrollIds == null || payrollIds.isEmpty()) {
      return Map.of();
    }
    return itemRepo.findByLuongIdInOrderByLuongIdAscIdAsc(payrollIds)
        .stream()
        .collect(Collectors.groupingBy(PayrollItemEntity::getLuongId, Collectors.toList()));
  }

  private List<ResolvedPayrollItem> resolveItems(List<PayrollItemRequest> itemRequests) {
    List<ResolvedPayrollItem> items = new ArrayList<>();
    for (PayrollItemRequest item : itemRequests) {
      PayrollItemType type = PayrollItemType.from(item.loai);
      LookupValue lookup;
      switch (type) {
        case PHU_CAP:
          lookup = getLookupValue(
              "select TenPhuCap as TenMuc, SoTienPhuCap as SoTien from phucap where ID = ?",
              item.refId,
              "Khong tim thay phu cap"
          );
          break;
        case KHEN_THUONG:
          lookup = getLookupValue(
              "select LyDoKhenThuong as TenMuc, SoTienKhenThuong as SoTien from khenthuong where ID = ?",
              item.refId,
              "Khong tim thay khen thuong"
          );
          break;
        case KHOAN_TRU:
          lookup = getLookupValue(
              "select TenKhoanTru as TenMuc, SoTien as SoTien from khoantru where ID = ?",
              item.refId,
              "Khong tim thay khoan tru"
          );
          break;
        default:
          throw new NotFoundException("Loai chi tiet luong khong hop le");
      }
      items.add(new ResolvedPayrollItem(type, item.refId, lookup.tenMuc, lookup.soTien));
    }
    return items.stream()
        .sorted(Comparator
            .comparing((ResolvedPayrollItem it) -> it.type().ordinal())
            .thenComparing(ResolvedPayrollItem::refId))
        .collect(Collectors.toList());
  }

  private LookupValue getLookupValue(String sql, Integer id, String notFoundMessage) {
    LookupValue value = jdbc.query(
        sql,
        ps -> ps.setInt(1, id),
        rs -> rs.next() ? new LookupValue(rs.getString("TenMuc"), rs.getInt("SoTien")) : null
    );
    if (value == null) {
      throw new NotFoundException(notFoundMessage);
    }
    return value;
  }

  private Integer getIntOrThrow(String sql, Integer id, String notFoundMessage) {
    Integer v = jdbc.query(sql, ps -> ps.setInt(1, id), rs -> rs.next() ? rs.getInt(1) : null);
    if (v == null) {
      throw new NotFoundException(notFoundMessage);
    }
    return v;
  }

  private Double getDoubleOrThrow(String sql, Integer id, String notFoundMessage) {
    Double v = jdbc.query(sql, ps -> ps.setInt(1, id), rs -> rs.next() ? rs.getDouble(1) : null);
    if (v == null) {
      throw new NotFoundException(notFoundMessage);
    }
    return v;
  }

  private WorkTimeInfo getWorkTimeOrThrow(Integer id) {
    WorkTimeInfo info = jdbc.query(
        "select NhanVienID, Thang from thoigianlamviec where ID = ?",
        ps -> ps.setInt(1, id),
        rs -> rs.next()
            ? new WorkTimeInfo(rs.getInt("NhanVienID"), rs.getTimestamp("Thang").toLocalDateTime())
            : null
    );
    if (info == null) {
      throw new NotFoundException("Khong tim thay du lieu thoi gian lam viec");
    }
    return info;
  }

  private Integer getEffectivePositionOrThrow(Integer nhanVienId, LocalDateTime thang) {
    LocalDateTime atStart = thang.withHour(0).withMinute(0).withSecond(0).withNano(0);
    LocalDateTime atEnd = thang.withHour(23).withMinute(59).withSecond(59).withNano(0);
    Integer id = jdbc.query(
        "select q.ChucVuID from quatrinhcongtac q " +
            "where q.NhanVienID = ? and q.TuNgay <= ? and (q.DenNgay is null or q.DenNgay >= ?) " +
            "order by q.TuNgay desc limit 1",
        ps -> {
          ps.setInt(1, nhanVienId);
          ps.setObject(2, atEnd);
          ps.setObject(3, atStart);
        },
        rs -> rs.next() ? rs.getInt(1) : null
    );
    if (id == null) {
      throw new NotFoundException("Khong tim thay chuc vu hieu luc theo thoi gian cong tac");
    }
    return id;
  }

  private String getStringOrThrow(String sql, Integer id, String notFoundMessage) {
    String v = jdbc.query(sql, ps -> ps.setInt(1, id), rs -> rs.next() ? rs.getString(1) : null);
    if (v == null) {
      throw new NotFoundException(notFoundMessage);
    }
    return v;
  }

  private Integer resolveLuongCoBanId(Integer baseSalary, Integer currentLuongCoBanId) {
    Integer byAmount = jdbc.query(
        "select ID from luongcoban where SoTien = ? order by ID asc limit 1",
        ps -> ps.setInt(1, baseSalary == null ? 0 : baseSalary),
        rs -> rs.next() ? rs.getInt(1) : null
    );
    if (byAmount != null) {
      return byAmount;
    }
    if (currentLuongCoBanId != null && currentLuongCoBanId > 0) {
      return currentLuongCoBanId;
    }
    Integer fallback = jdbc.query(
        "select ID from luongcoban order by ID asc limit 1",
        rs -> rs.next() ? rs.getInt(1) : null
    );
    if (fallback == null) {
      throw new NotFoundException("Khong tim thay du lieu luong co ban");
    }
    return fallback;
  }

  private static Integer firstRefId(List<ResolvedPayrollItem> items) {
    return items.isEmpty() ? 0 : items.get(0).refId();
  }

  private static String joinNames(List<ResolvedPayrollItem> items) {
    return items.stream().map(ResolvedPayrollItem::name).filter(Objects::nonNull).collect(Collectors.joining(", "));
  }

  private PayrollDto toPayrollDto(PayrollEntity payroll, List<PayrollItemEntity> items) {
    PayrollDto dto = PayrollDto.fromEntity(payroll, items);
    Integer luongCoBan = getIntOrThrow(
        "select LuongCoBan from chucvu where ID = ?",
        payroll.getChucVuId(),
        "Khong tim thay luong co ban cua chuc vu"
    );
    String tenChucVu = getStringOrThrow(
        "select TenChucVu from chucvu where ID = ?",
        payroll.getChucVuId(),
        "Khong tim thay chuc vu"
    );
    WorkTimeBreakdown workTime = getWorkTimeBreakdownOrThrow(payroll.getThoiGianLamViecId());

    int tongPhuCap = items.stream()
        .filter(item -> PayrollItemType.PHU_CAP.name().equals(item.getLoai()))
        .map(PayrollItemEntity::getSoTien)
        .filter(Objects::nonNull)
        .mapToInt(Integer::intValue)
        .sum();
    int tongKhenThuong = items.stream()
        .filter(item -> PayrollItemType.KHEN_THUONG.name().equals(item.getLoai()))
        .map(PayrollItemEntity::getSoTien)
        .filter(Objects::nonNull)
        .mapToInt(Integer::intValue)
        .sum();
    int tongKhoanTru = items.stream()
        .filter(item -> PayrollItemType.KHOAN_TRU.name().equals(item.getLoai()))
        .map(PayrollItemEntity::getSoTien)
        .filter(Objects::nonNull)
        .mapToInt(Integer::intValue)
        .sum();

    float luongNgay = luongCoBan / 26f;
    float luongCongThuong = luongNgay * workTime.soNgayCongTinhLuong.floatValue();
    float luongTangCa = luongNgay * workTime.tongNgayTangCaDaDuyet.floatValue() * 2f;

    dto.tenChucVu = tenChucVu;
    dto.luongCoBan = luongCoBan;
    dto.luongTheoNgay = luongNgay;
    dto.soNgayCongGoc = workTime.soNgayCongGoc;
    dto.tongNgayNghiDaDuyet = workTime.tongNgayNghiDaDuyet;
    dto.tongNgayTangCaDaDuyet = workTime.tongNgayTangCaDaDuyet;
    dto.soNgayCongTinhLuong = workTime.soNgayCongTinhLuong;
    dto.thangNam = workTime.thangNam;
    dto.luongCongThuong = Math.round(luongCongThuong);
    dto.luongTangCa = Math.round(luongTangCa);
    dto.tongPhuCap = tongPhuCap;
    dto.tongKhenThuong = tongKhenThuong;
    dto.tongKhoanTru = tongKhoanTru;
    return dto;
  }

  private WorkTimeBreakdown getWorkTimeBreakdownOrThrow(Integer id) {
    WorkTimeBreakdown info = jdbc.query(
        "select SoNgayCongGoc, TongNgayNghiDaDuyet, TongNgayTangCaDaDuyet, SoNgayCongTinhLuong, ThangNam " +
            "from thoigianlamviec where ID = ?",
        ps -> ps.setInt(1, id),
        rs -> rs.next()
            ? new WorkTimeBreakdown(
                rs.getDouble("SoNgayCongGoc"),
                rs.getDouble("TongNgayNghiDaDuyet"),
                rs.getDouble("TongNgayTangCaDaDuyet"),
                rs.getDouble("SoNgayCongTinhLuong"),
                rs.getString("ThangNam")
            )
            : null
    );
    if (info == null) {
      throw new NotFoundException("Khong tim thay du lieu thoi gian lam viec");
    }
    return info;
  }

  private static class WorkTimeInfo {
    final Integer nhanVienId;
    final LocalDateTime thang;

    WorkTimeInfo(Integer nhanVienId, LocalDateTime thang) {
      this.nhanVienId = nhanVienId;
      this.thang = thang;
    }
  }

  private static class WorkTimeBreakdown {
    final Double soNgayCongGoc;
    final Double tongNgayNghiDaDuyet;
    final Double tongNgayTangCaDaDuyet;
    final Double soNgayCongTinhLuong;
    final String thangNam;

    WorkTimeBreakdown(
        Double soNgayCongGoc,
        Double tongNgayNghiDaDuyet,
        Double tongNgayTangCaDaDuyet,
        Double soNgayCongTinhLuong,
        String thangNam
    ) {
      this.soNgayCongGoc = soNgayCongGoc;
      this.tongNgayNghiDaDuyet = tongNgayNghiDaDuyet;
      this.tongNgayTangCaDaDuyet = tongNgayTangCaDaDuyet;
      this.soNgayCongTinhLuong = soNgayCongTinhLuong;
      this.thangNam = thangNam;
    }
  }

  private static class LookupValue {
    final String tenMuc;
    final Integer soTien;

    LookupValue(String tenMuc, Integer soTien) {
      this.tenMuc = tenMuc;
      this.soTien = soTien;
    }
  }

  private static class ResolvedPayrollItem {
    private final PayrollItemType type;
    private final Integer refId;
    private final String name;
    private final Integer amount;

    ResolvedPayrollItem(PayrollItemType type, Integer refId, String name, Integer amount) {
      this.type = type;
      this.refId = refId;
      this.name = name;
      this.amount = amount;
    }

    PayrollItemType type() {
      return type;
    }

    Integer refId() {
      return refId;
    }

    String name() {
      return name;
    }

    Integer amount() {
      return amount;
    }
  }

  private enum PayrollItemType {
    PHU_CAP,
    KHEN_THUONG,
    KHOAN_TRU;

    static PayrollItemType from(String raw) {
      if (raw == null || raw.isBlank()) {
        throw new NotFoundException("Loai chi tiet luong khong hop le");
      }
      try {
        return PayrollItemType.valueOf(raw.trim().toUpperCase());
      } catch (IllegalArgumentException e) {
        throw new NotFoundException("Loai chi tiet luong khong hop le");
      }
    }
  }

  public static class UpsertPayrollRequest {
    @NotNull
    public Integer nhanVienId;

    @NotNull
    public Integer chucVuId;

    @NotNull
    public Integer thoiGianLamViecId;

    @NotNull
    public LocalDateTime ngayThanhToan;

    @NotBlank
    @Size(max = 100)
    public String phuongThucThanhToan;

    @NotEmpty
    public List<@Valid PayrollItemRequest> items;
  }

  public static class PayrollItemRequest {
    @NotBlank
    @Size(max = 20)
    public String loai;

    @NotNull
    public Integer refId;
  }

  public static class PayrollDto {
    public Integer id;
    public Integer nhanVienId;
    public Integer chucVuId;
    public Integer thoiGianLamViecId;
    public Integer phuCapId;
    public Integer khenThuongId;
    public Integer khoanTruId;
    public Float tongThuNhap;
    public LocalDateTime ngayThanhToan;
    public String phuongThucThanhToan;
    public String tenKhoanTruId;
    public String lyDoKhenThuongId;
    public String tenPhuCapId;
    public List<PayrollItemDto> items;
    public String tenChucVu;
    public Integer luongCoBan;
    public Float luongTheoNgay;
    public Double soNgayCongGoc;
    public Double tongNgayNghiDaDuyet;
    public Double tongNgayTangCaDaDuyet;
    public Double soNgayCongTinhLuong;
    public String thangNam;
    public Integer luongCongThuong;
    public Integer luongTangCa;
    public Integer tongPhuCap;
    public Integer tongKhenThuong;
    public Integer tongKhoanTru;

    public static PayrollDto fromEntity(PayrollEntity p, List<PayrollItemEntity> items) {
      PayrollDto dto = new PayrollDto();
      dto.id = p.getId();
      dto.nhanVienId = p.getNhanVienId();
      dto.chucVuId = p.getChucVuId();
      dto.thoiGianLamViecId = p.getThoiGianLamViecId();
      dto.phuCapId = p.getPhuCapId();
      dto.khenThuongId = p.getKhenThuongId();
      dto.khoanTruId = p.getKhoanTruId();
      dto.tongThuNhap = p.getTongThuNhap();
      dto.ngayThanhToan = p.getNgayThanhToan();
      dto.phuongThucThanhToan = p.getPhuongThucThanhToan();
      dto.tenKhoanTruId = p.getTenKhoanTruId();
      dto.lyDoKhenThuongId = p.getLyDoKhenThuongId();
      dto.tenPhuCapId = p.getTenPhuCapId();
      dto.items = items.stream().map(PayrollItemDto::fromEntity).collect(Collectors.toList());
      return dto;
    }
  }

  public static class PayrollItemDto {
    public Integer id;
    public String loai;
    public Integer refId;
    public String tenMuc;
    public Integer soTien;

    public static PayrollItemDto fromEntity(PayrollItemEntity entity) {
      PayrollItemDto dto = new PayrollItemDto();
      dto.id = entity.getId();
      dto.loai = entity.getLoai();
      dto.refId = entity.getRefId();
      dto.tenMuc = entity.getTenMuc();
      dto.soTien = entity.getSoTien();
      return dto;
    }
  }

  public static class EffectivePositionDto {
    public Integer chucVuId;
    public String tenChucVu;
  }
}
