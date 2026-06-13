package com.qlns.hrmservice.worktime;

import com.qlns.hrmservice.security.HrmAccess;
import com.qlns.hrmservice.workhistory.EffectiveWorkPhaseService;
import com.qlns.hrmservice.web.ConflictException;
import com.qlns.hrmservice.web.NotFoundException;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import javax.validation.Valid;
import javax.validation.constraints.DecimalMax;
import javax.validation.constraints.DecimalMin;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
@RequestMapping("/work-time")
public class WorkTimeController {
  private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("MM/yyyy");

  private final WorkTimeRepository repo;
  private final WorkTimeAdjustmentService adjustmentService;
  private final EffectiveWorkPhaseService effectiveWorkPhaseService;

  public WorkTimeController(
      WorkTimeRepository repo,
      WorkTimeAdjustmentService adjustmentService,
      EffectiveWorkPhaseService effectiveWorkPhaseService
  ) {
    this.repo = repo;
    this.adjustmentService = adjustmentService;
    this.effectiveWorkPhaseService = effectiveWorkPhaseService;
  }

  @GetMapping
  public Page<WorkTimeDto> list(
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "thangNam", required = false) String thangNam,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    Integer scopedEmployeeId = HrmAccess.scopedEmployeeId(role, nhanVienIdHeader, employeeId);
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(scopedEmployeeId, thangNam, pageable).map(WorkTimeDto::fromEntity);
  }

  @GetMapping("/{id}")
  public WorkTimeDto detail(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    WorkTimeEntity w = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay thoi gian lam viec"));
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, w.getNhanVienId());
    return WorkTimeDto.fromEntity(w);
  }

  @PostMapping("/recalculate")
  public ResponseEntity<?> recalculate(
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    adjustmentService.recalculateAll(employeeId);
    return ResponseEntity.noContent().build();
  }

  @PostMapping
  public ResponseEntity<WorkTimeDto> create(
      @Valid @RequestBody UpsertWorkTimeRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    WorkTimeEntity w = new WorkTimeEntity();
    apply(w, req, null);
    WorkTimeEntity saved = adjustmentService.initializeAndRecalculate(w);
    return ResponseEntity.status(HttpStatus.CREATED).body(WorkTimeDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public WorkTimeDto update(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpsertWorkTimeRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    WorkTimeEntity w = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay thoi gian lam viec"));
    apply(w, req, id);
    WorkTimeEntity saved = adjustmentService.initializeAndRecalculate(w);
    return WorkTimeDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    if (!repo.existsById(id)) {
      throw new NotFoundException("Khong tim thay thoi gian lam viec");
    }
    try {
      repo.deleteById(id);
    } catch (DataIntegrityViolationException ex) {
      throw new ConflictException("Thoi gian lam viec dang duoc su dung trong bang luong, khong the xoa");
    }
    return ResponseEntity.noContent().build();
  }

  private void apply(WorkTimeEntity w, UpsertWorkTimeRequest req, Integer editingId) {
    String thangNam = req.thangNam == null ? "" : req.thangNam.trim();
    LocalDate thang = parseMonthOrThrow(thangNam);

    boolean duplicate = editingId == null
        ? repo.existsByNhanVienIdAndThang(req.nhanVienId, thang)
        : repo.existsByNhanVienIdAndThangAndIdNot(req.nhanVienId, thang, editingId);
    if (duplicate) {
      throw new ConflictException("Nhan vien da co thoi gian lam viec trong thang nay");
    }
    effectiveWorkPhaseService.requireEffectivePhase(req.nhanVienId, thang);

    w.setNhanVienId(req.nhanVienId);
    w.setSoNgayCongGoc(req.soNgayCongGoc);
    w.setThangNam(thangNam);
    w.setThang(thang);
  }

  private LocalDate parseMonthOrThrow(String thangNam) {
    try {
      return YearMonth.parse(thangNam, MONTH_FORMAT).atDay(1);
    } catch (DateTimeParseException ex) {
      throw new ConflictException("Thang/Nam khong hop le. Dinh dang dung la MM/YYYY");
    }
  }

  public static class UpsertWorkTimeRequest {
    @NotNull
    public Integer nhanVienId;

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("31.0")
    public Double soNgayCongGoc;

    @NotBlank
    public String thangNam;
  }

  public static class WorkTimeDto {
    public Integer id;
    public Integer nhanVienId;
    public Double soNgayCongGoc;
    public Double tongNgayNghiDaDuyet;
    public Double tongNgayTangCaDaDuyet;
    public Double soNgayCongTinhLuong;
    public String thangNam;

    public static WorkTimeDto fromEntity(WorkTimeEntity w) {
      WorkTimeDto dto = new WorkTimeDto();
      dto.id = w.getId();
      dto.nhanVienId = w.getNhanVienId();
      dto.soNgayCongGoc = w.getSoNgayCongGoc();
      dto.tongNgayNghiDaDuyet = w.getTongNgayNghiDaDuyet();
      dto.tongNgayTangCaDaDuyet = w.getTongNgayTangCaDaDuyet();
      dto.soNgayCongTinhLuong = w.getSoNgayCongTinhLuong();
      dto.thangNam = w.getThangNam();
      return dto;
    }
  }
}
