package com.qlns.hrmservice.contract;

import com.qlns.hrmservice.security.HrmAccess;
import com.qlns.hrmservice.shared.CodeGenerator;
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
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/contracts")
public class ContractController {
  private final ContractRepository repo;
  private final CodeGenerator codes;

  public ContractController(ContractRepository repo, CodeGenerator codes) {
    this.repo = repo;
    this.codes = codes;
  }

  @GetMapping
  public Page<ContractDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "status", required = false) String status,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    Integer scopedEmployeeId = HrmAccess.scopedEmployeeId(role, nhanVienIdHeader, employeeId);
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    LocalDateTime now = LocalDateTime.now();
    return repo.search(keyword, scopedEmployeeId, normalizeStatus(status), now, now.plusDays(30), pageable).map(ContractDto::fromEntity);
  }

  @GetMapping("/{id}")
  public ContractDto detail(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    ContractEntity c = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy hợp đồng"));
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, c.getNhanVienId());
    return ContractDto.fromEntity(c);
  }

  @PostMapping
  public ResponseEntity<ContractDto> create(
      @Valid @RequestBody UpsertContractRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    ContractEntity c = new ContractEntity();
    c.setMaHopDong(codes.nextHopDongCode());
    apply(c, req);
    ContractEntity saved = repo.save(c);
    return ResponseEntity.status(HttpStatus.CREATED).body(ContractDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public ContractDto update(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpsertContractRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    ContractEntity c = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy hợp đồng"));
    apply(c, req);
    ContractEntity saved = repo.save(c);
    return ContractDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy hợp đồng");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(ContractEntity c, UpsertContractRequest req) {
    validateDates(req);
    validateOverlappedContract(c.getId(), req);
    c.setNhanVienId(req.nhanVienId);
    c.setNgayVaoLam(req.ngayVaoLam);
    c.setNgayKetThuc(req.ngayKetThuc);
    c.setMoTa(req.moTa);
    c.setNgayKy(req.ngayKy);
  }

  private String normalizeStatus(String status) {
    if (status == null || status.isBlank()) return null;
    return status.trim().toUpperCase();
  }

  private void validateDates(UpsertContractRequest req) {
    if (!req.ngayKetThuc.isAfter(req.ngayVaoLam)) {
      throw new BadRequestException("Ngay ket thuc phai sau ngay vao lam");
    }
    if (req.ngayKy.isAfter(req.ngayVaoLam)) {
      throw new BadRequestException("Ngay ky khong duoc sau ngay vao lam");
    }
  }

  private void validateOverlappedContract(Integer currentId, UpsertContractRequest req) {
    boolean overlapped;
    if (currentId == null) {
      overlapped = repo.existsByNhanVienIdAndNgayVaoLamLessThanAndNgayKetThucGreaterThan(
          req.nhanVienId,
          req.ngayKetThuc,
          req.ngayVaoLam
      );
    } else {
      overlapped = repo.existsByNhanVienIdAndNgayVaoLamLessThanAndNgayKetThucGreaterThanAndIdNot(
          req.nhanVienId,
          req.ngayKetThuc,
          req.ngayVaoLam,
          currentId
      );
    }
    if (overlapped) {
      throw new ConflictException("Nhan vien da co hop dong trung khoang thoi gian");
    }
  }

  public static class UpsertContractRequest {
    @NotNull
    public Integer nhanVienId;

    @NotNull
    public LocalDateTime ngayVaoLam;

    @NotNull
    public LocalDateTime ngayKetThuc;

    @Size(max = 5000)
    public String moTa;

    @NotNull
    public LocalDateTime ngayKy;
  }

  public static class ContractDto {
    public Integer id;
    public String maHopDong;
    public Integer nhanVienId;
    public LocalDateTime ngayVaoLam;
    public LocalDateTime ngayKetThuc;
    public String moTa;
    public LocalDateTime ngayKy;

    public static ContractDto fromEntity(ContractEntity c) {
      ContractDto dto = new ContractDto();
      dto.id = c.getId();
      dto.maHopDong = c.getMaHopDong();
      dto.nhanVienId = c.getNhanVienId();
      dto.ngayVaoLam = c.getNgayVaoLam();
      dto.ngayKetThuc = c.getNgayKetThuc();
      dto.moTa = c.getMoTa();
      dto.ngayKy = c.getNgayKy();
      return dto;
    }
  }
}

