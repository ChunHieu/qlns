package com.qlns.hrmservice.leaverequest;

import com.qlns.hrmservice.shared.CodeGenerator;
import com.qlns.hrmservice.workhistory.EffectiveWorkPhaseService;
import com.qlns.hrmservice.worktime.WorkTimeAdjustmentService;
import com.qlns.hrmservice.web.BadRequestException;
import com.qlns.hrmservice.web.NotFoundException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/leave-requests")
public class LeaveRequestController {
  private final LeaveRequestRepository repo;
  private final CodeGenerator codes;
  private final WorkTimeAdjustmentService workTimeAdjustmentService;
  private final EffectiveWorkPhaseService effectiveWorkPhaseService;

  public LeaveRequestController(
      LeaveRequestRepository repo,
      CodeGenerator codes,
      WorkTimeAdjustmentService workTimeAdjustmentService,
      EffectiveWorkPhaseService effectiveWorkPhaseService
  ) {
    this.repo = repo;
    this.codes = codes;
    this.workTimeAdjustmentService = workTimeAdjustmentService;
    this.effectiveWorkPhaseService = effectiveWorkPhaseService;
  }

  @GetMapping
  public Page<LeaveRequestDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "status", required = false) String status,
      @RequestParam(value = "requestType", required = false) String requestType,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(
        page,
        safeSize,
        Sort.by(Sort.Direction.DESC, "updatedAt").and(Sort.by(Sort.Direction.DESC, "id"))
    );
    return repo.search(normalizeKeyword(keyword), employeeId, normalizeNullable(status), normalizeNullable(requestType), pageable)
        .map(LeaveRequestDto::fromEntity);
  }

  @GetMapping("/{id}")
  public LeaveRequestDto detail(@PathVariable("id") Integer id) {
    return repo.findById(id).map(LeaveRequestDto::fromEntity)
        .orElseThrow(() -> new NotFoundException("Khong tim thay don"));
  }

  @PutMapping("/{id}/approve")
  public LeaveRequestDto approve(
      @PathVariable("id") Integer id,
      @Valid @RequestBody ReviewLeaveRequest req,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    LeaveRequestEntity entity = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay don"));
    ensurePending(entity);
    ensureEffectiveWorkCoverage(entity.getNhanVienId(), entity.getTuNgay(), entity.getDenNgay());
    entity.setTrangThai(Status.APPROVED.name());
    entity.setNguoiDuyetId(parseUserId(userIdHeader));
    entity.setGhiChuDuyet(normalizeNullable(req.ghiChuDuyet));
    entity.setUpdatedAt(LocalDateTime.now());
    LeaveRequestEntity saved = repo.save(entity);
    workTimeAdjustmentService.applyApprovedRequest(saved);
    return LeaveRequestDto.fromEntity(saved);
  }

  @PutMapping("/{id}/reject")
  public LeaveRequestDto reject(
      @PathVariable("id") Integer id,
      @Valid @RequestBody ReviewLeaveRequest req,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    LeaveRequestEntity entity = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay don"));
    ensurePending(entity);
    entity.setTrangThai(Status.REJECTED.name());
    entity.setNguoiDuyetId(parseUserId(userIdHeader));
    entity.setGhiChuDuyet(normalizeRequired(req.ghiChuDuyet, "Ghi chu tu choi khong duoc de trong"));
    entity.setUpdatedAt(LocalDateTime.now());
    return LeaveRequestDto.fromEntity(repo.save(entity));
  }

  public LeaveRequestDto createSelf(Integer nhanVienId, CreateLeaveRequest req) {
    LeaveRequestEntity entity = new LeaveRequestEntity();
    entity.setMaDon(codes.nextDonNghiCode());
    entity.setNhanVienId(nhanVienId);
    applySelf(entity, req);
    LocalDateTime now = LocalDateTime.now();
    entity.setTrangThai(Status.PENDING.name());
    entity.setNguoiDuyetId(null);
    entity.setGhiChuDuyet(null);
    entity.setCreatedAt(now);
    entity.setUpdatedAt(now);
    return LeaveRequestDto.fromEntity(repo.save(entity));
  }

  public LeaveRequestDto cancelSelf(Integer nhanVienId, Integer id) {
    LeaveRequestEntity entity = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay don"));
    if (!nhanVienId.equals(entity.getNhanVienId())) {
      throw new NotFoundException("Khong tim thay don");
    }
    ensurePending(entity);
    entity.setTrangThai(Status.CANCELLED.name());
    entity.setUpdatedAt(LocalDateTime.now());
    return LeaveRequestDto.fromEntity(repo.save(entity));
  }

  private void applySelf(LeaveRequestEntity entity, CreateLeaveRequest req) {
    String requestType = normalizeRequired(req.loaiDon, "Loai don khong duoc de trong").toUpperCase();
    if (!RequestType.NGHI_PHEP.name().equals(requestType) && !RequestType.TANG_CA.name().equals(requestType)) {
      throw new BadRequestException("Loai don chua duoc ho tro");
    }
    LocalDateTime from = req.tuNgay;
    LocalDateTime to = req.denNgay;
    if (to.isBefore(from)) {
      throw new BadRequestException("Den ngay phai lon hon hoac bang tu ngay");
    }
    ensureEffectiveWorkCoverage(entity.getNhanVienId(), from, to);
    entity.setLoaiDon(requestType);
    entity.setTuNgay(from);
    entity.setDenNgay(to);
    entity.setSoNgay(calculateDays(from, to));
    entity.setLyDo(normalizeRequired(req.lyDo, "Ly do khong duoc de trong"));
  }

  private static double calculateDays(LocalDateTime from, LocalDateTime to) {
    LocalDate start = from.toLocalDate();
    LocalDate end = to.toLocalDate();
    return ChronoUnit.DAYS.between(start, end) + 1;
  }

  private static void ensurePending(LeaveRequestEntity entity) {
    if (!Status.PENDING.name().equals(entity.getTrangThai())) {
      throw new BadRequestException("Chi co the xu ly don dang cho duyet");
    }
  }

  private static Integer parseUserId(String header) {
    if (header == null || header.isBlank()) {
      return null;
    }
    try {
      return Integer.valueOf(header.trim());
    } catch (NumberFormatException e) {
      return null;
    }
  }

  private static String normalizeKeyword(String value) {
    return value == null || value.trim().isEmpty() ? null : value.trim();
  }

  private static String normalizeNullable(String value) {
    if (value == null) return null;
    String trimmed = value.trim();
    return trimmed.isEmpty() ? null : trimmed;
  }

  private static String normalizeRequired(String value, String message) {
    String trimmed = value == null ? "" : value.trim();
    if (trimmed.isEmpty()) {
      throw new BadRequestException(message);
    }
    return trimmed;
  }

  private void ensureEffectiveWorkCoverage(Integer nhanVienId, LocalDateTime from, LocalDateTime to) {
    effectiveWorkPhaseService.requireEffectiveCoverage(nhanVienId, from, to);
  }

  private enum Status {
    PENDING,
    APPROVED,
    REJECTED,
    CANCELLED
  }

  private enum RequestType {
    NGHI_PHEP,
    TANG_CA
  }

  public static class CreateLeaveRequest {
    @NotBlank
    @Size(max = 50)
    public String loaiDon;

    @NotNull
    public LocalDateTime tuNgay;

    @NotNull
    public LocalDateTime denNgay;

    @NotBlank
    @Size(max = 5000)
    public String lyDo;
  }

  public static class ReviewLeaveRequest {
    @Size(max = 5000)
    public String ghiChuDuyet;
  }

  public static class LeaveRequestDto {
    public Integer id;
    public String maDon;
    public Integer nhanVienId;
    public String loaiDon;
    public LocalDateTime tuNgay;
    public LocalDateTime denNgay;
    public Double soNgay;
    public String lyDo;
    public String trangThai;
    public Integer nguoiDuyetId;
    public String ghiChuDuyet;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;

    public static LeaveRequestDto fromEntity(LeaveRequestEntity entity) {
      LeaveRequestDto dto = new LeaveRequestDto();
      dto.id = entity.getId();
      dto.maDon = entity.getMaDon();
      dto.nhanVienId = entity.getNhanVienId();
      dto.loaiDon = entity.getLoaiDon();
      dto.tuNgay = entity.getTuNgay();
      dto.denNgay = entity.getDenNgay();
      dto.soNgay = entity.getSoNgay();
      dto.lyDo = entity.getLyDo();
      dto.trangThai = entity.getTrangThai();
      dto.nguoiDuyetId = entity.getNguoiDuyetId();
      dto.ghiChuDuyet = entity.getGhiChuDuyet();
      dto.createdAt = entity.getCreatedAt();
      dto.updatedAt = entity.getUpdatedAt();
      return dto;
    }
  }
}
