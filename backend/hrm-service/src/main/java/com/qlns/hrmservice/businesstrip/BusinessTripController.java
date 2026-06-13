package com.qlns.hrmservice.businesstrip;

import com.qlns.hrmservice.security.HrmAccess;
import com.qlns.hrmservice.shared.CodeGenerator;
import com.qlns.hrmservice.workhistory.EffectiveWorkPhaseService;
import com.qlns.hrmservice.web.BadRequestException;
import com.qlns.hrmservice.web.ConflictException;
import com.qlns.hrmservice.web.NotFoundException;
import java.time.LocalDateTime;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/business-trips")
public class BusinessTripController {
  private final BusinessTripRepository repo;
  private final CodeGenerator codes;
  private final EffectiveWorkPhaseService effectiveWorkPhaseService;

  public BusinessTripController(BusinessTripRepository repo, CodeGenerator codes, EffectiveWorkPhaseService effectiveWorkPhaseService) {
    this.repo = repo;
    this.codes = codes;
    this.effectiveWorkPhaseService = effectiveWorkPhaseService;
  }

  @GetMapping
  public Page<BusinessTripDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "status", required = false) Boolean status,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    Integer scopedEmployeeId = HrmAccess.scopedEmployeeId(role, nhanVienIdHeader, employeeId);
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, scopedEmployeeId, status, pageable).map(BusinessTripDto::fromEntity);
  }

  @GetMapping("/{id}")
  public BusinessTripDto detail(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    BusinessTripEntity b = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy công tác"));
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, b.getNhanVienId());
    return BusinessTripDto.fromEntity(b);
  }

  @PostMapping
  public ResponseEntity<BusinessTripDto> create(
      @Valid @RequestBody UpsertBusinessTripRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    BusinessTripEntity b = new BusinessTripEntity();
    b.setMaCongTac(codes.nextCongTacCode());
    apply(b, req);
    BusinessTripEntity saved = repo.save(b);
    return ResponseEntity.status(HttpStatus.CREATED).body(BusinessTripDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public BusinessTripDto update(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpsertBusinessTripRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    BusinessTripEntity b = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy công tác"));
    apply(b, req);
    BusinessTripEntity saved = repo.save(b);
    return BusinessTripDto.fromEntity(saved);
  }

  @PatchMapping("/{id}/status")
  public BusinessTripDto updateStatus(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpdateBusinessTripStatusRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    BusinessTripEntity b = repo.findById(id)
        .orElseThrow(() -> new NotFoundException("Không tìm thấy lịch công tác"));
    b.setTrangThai(req.trangThai);
    return BusinessTripDto.fromEntity(repo.save(b));
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy công tác");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(BusinessTripEntity b, UpsertBusinessTripRequest req) {
    validateDates(req);
    validateOverlappedTrip(b.getId(), req);
    effectiveWorkPhaseService.requireEffectiveCoverage(req.nhanVienId, req.ngayBatDau, req.ngayKetThuc);
    b.setNhanVienId(req.nhanVienId);
    b.setNgayBatDau(req.ngayBatDau);
    b.setNgayKetThuc(req.ngayKetThuc);
    b.setDiaDiem(req.diaDiem.trim());
    b.setMucDich(req.mucDich.trim());
    b.setTrangThai(req.trangThai);
  }

  private void validateDates(UpsertBusinessTripRequest req) {
    if (!req.ngayKetThuc.isAfter(req.ngayBatDau)) {
      throw new BadRequestException("Ngay ket thuc phai sau ngay bat dau");
    }
  }

  private void validateOverlappedTrip(Integer currentId, UpsertBusinessTripRequest req) {
    boolean overlapped;
    if (currentId == null) {
      overlapped = repo.existsByNhanVienIdAndNgayBatDauLessThanAndNgayKetThucGreaterThan(
          req.nhanVienId,
          req.ngayKetThuc,
          req.ngayBatDau
      );
    } else {
      overlapped = repo.existsByNhanVienIdAndNgayBatDauLessThanAndNgayKetThucGreaterThanAndIdNot(
          req.nhanVienId,
          req.ngayKetThuc,
          req.ngayBatDau,
          currentId
      );
    }
    if (overlapped) {
      throw new ConflictException("Nhan vien da co lich cong tac trung khoang thoi gian");
    }
  }

  public static class UpsertBusinessTripRequest {
    @NotNull
    public Integer nhanVienId;

    @NotNull
    public LocalDateTime ngayBatDau;

    @NotNull
    public LocalDateTime ngayKetThuc;

    @NotBlank
    @Size(max = 5000)
    public String diaDiem;

    @NotBlank
    @Size(max = 5000)
    public String mucDich;

    @NotNull
    public Boolean trangThai;
  }

  public static class UpdateBusinessTripStatusRequest {
    @NotNull
    public Boolean trangThai;
  }

  public static class BusinessTripDto {
    public Integer id;
    public String maCongTac;
    public Integer nhanVienId;
    public LocalDateTime ngayBatDau;
    public LocalDateTime ngayKetThuc;
    public String diaDiem;
    public String mucDich;
    public Boolean trangThai;

    public static BusinessTripDto fromEntity(BusinessTripEntity b) {
      BusinessTripDto dto = new BusinessTripDto();
      dto.id = b.getId();
      dto.maCongTac = b.getMaCongTac();
      dto.nhanVienId = b.getNhanVienId();
      dto.ngayBatDau = b.getNgayBatDau();
      dto.ngayKetThuc = b.getNgayKetThuc();
      dto.diaDiem = b.getDiaDiem();
      dto.mucDich = b.getMucDich();
      dto.trangThai = b.getTrangThai();
      return dto;
    }
  }
}

