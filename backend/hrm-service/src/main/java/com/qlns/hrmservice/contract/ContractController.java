package com.qlns.hrmservice.contract;

import com.qlns.hrmservice.employee.EmployeeEntity;
import com.qlns.hrmservice.employee.EmployeeRepository;
import com.qlns.hrmservice.security.HrmAccess;
import com.qlns.hrmservice.shared.CodeGenerator;
import com.qlns.hrmservice.web.BadRequestException;
import com.qlns.hrmservice.web.ConflictException;
import com.qlns.hrmservice.web.NotFoundException;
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
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/contracts")
public class ContractController {
  private final ContractRepository repo;
  private final EmployeeRepository employeeRepo;
  private final CodeGenerator codes;
  private final ContractWorkflowService workflowService;

  public ContractController(ContractRepository repo, EmployeeRepository employeeRepo, CodeGenerator codes, ContractWorkflowService workflowService) {
    this.repo = repo;
    this.employeeRepo = employeeRepo;
    this.codes = codes;
    this.workflowService = workflowService;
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
    return repo.search(keyword, scopedEmployeeId, normalizeStatus(status), pageable).map(ContractDto::fromEntity);
  }

  @GetMapping("/{id}")
  public ContractDto detail(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    ContractEntity c = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay hop dong"));
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, c.getNhanVienId());
    return ContractDto.fromEntity(c);
  }

  @GetMapping("/workflow-overview")
  public ContractWorkflowService.ContractWorkflowOverview workflowOverview(
      @RequestParam(value = "days", required = false, defaultValue = "30") int days,
      @RequestParam(value = "limit", required = false, defaultValue = "5") int limit,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    return workflowService.getWorkflowOverview(days, limit);
  }

  @GetMapping("/suggestions")
  public ContractWorkflowService.ContractSuggestion suggestion(
      @RequestParam("employeeId") Integer employeeId,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    return workflowService.getSuggestionForEmployee(employeeId);
  }

  @PostMapping
  public ResponseEntity<ContractDto> create(
      @Valid @RequestBody UpsertContractRequest req,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    HrmAccess.requireAdminScope(role);
    Integer actorUserId = parseUserId(userIdHeader);
    LocalDateTime now = LocalDateTime.now();
    ContractEntity c = new ContractEntity();
    c.setMaHopDong(codes.nextHopDongCode());
    c.setCreatedByUserId(actorUserId);
    c.setCreatedAt(now);
    c.setUpdatedByUserId(actorUserId);
    c.setUpdatedAt(now);
    apply(c, req);
    ContractEntity saved = repo.save(c);
    workflowService.syncAfterContractSaved(saved, actorUserId);
    return ResponseEntity.status(HttpStatus.CREATED).body(ContractDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public ContractDto update(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpsertContractRequest req,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    HrmAccess.requireAdminScope(role);
    ContractEntity c = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay hop dong"));
    if ("COMPLETED".equalsIgnoreCase(c.getTrangThai())) {
      throw new BadRequestException("Hop dong da hoan thanh. Hay dung chuc nang gui ky lai neu can cap nhat.");
    }
    apply(c, req);
    Integer actorUserId = parseUserId(userIdHeader);
    c.setUpdatedByUserId(actorUserId);
    c.setUpdatedAt(LocalDateTime.now());
    ContractEntity saved = repo.save(c);
    workflowService.syncAfterContractSaved(saved, actorUserId);
    return ContractDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    if (!repo.existsById(id)) {
      throw new NotFoundException("Khong tim thay hop dong");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  @PostMapping("/{id}/employee-sign")
  public ContractDto employeeSign(
      @PathVariable("id") Integer id,
      @Valid @RequestBody EmployeeSignContractRequest req,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    Integer ownEmployeeId = HrmAccess.employeeIdOrThrow(nhanVienIdHeader);
    ContractEntity c = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay hop dong"));
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, c.getNhanVienId());
    if (!ownEmployeeId.equals(c.getNhanVienId())) {
      throw new BadRequestException("Hop dong khong thuoc ve nhan vien hien tai");
    }
    String currentStatus = normalizeLifecycleStatus(c.getTrangThai());
    if (!"SENT_TO_EMPLOYEE".equals(currentStatus)) {
      throw new BadRequestException("Hop dong nay chua o trang thai cho nhan vien ky");
    }
    if (isBlank(c.getNguoiKyAdmin()) || c.getNgayKyAdmin() == null || isBlank(c.getChuKyAdminUrl())) {
      throw new BadRequestException("Ben cong ty chua ky hop dong nay");
    }

    EmployeeEntity employee = employeeRepo.findById(ownEmployeeId)
        .orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));

    c.setNguoiKyNhanVien(employee.getTenNv());
    c.setNgayKyNhanVien(req.ngayKyNhanVien == null ? LocalDateTime.now() : req.ngayKyNhanVien);
    if (c.getNgayGui() == null) {
      throw new BadRequestException("Hop dong chua co ngay gui cho nhan vien");
    }
    if (c.getNgayKyAdmin() != null && c.getNgayGui().isBefore(c.getNgayKyAdmin())) {
      throw new BadRequestException("Ngay gui khong hop le so voi ngay ky admin");
    }
    if (c.getNgayKyNhanVien().isBefore(c.getNgayGui())) {
      throw new BadRequestException("Ngay ky nhan vien khong duoc truoc ngay gui");
    }
    c.setChuKyNhanVienUrl(trimToNull(req.chuKyNhanVienUrl));
    if (isBlank(c.getChuKyNhanVienUrl())) {
      throw new BadRequestException("Vui long ky hop dong truoc khi xac nhan");
    }
    c.setTrangThai("COMPLETED");
    Integer actorUserId = parseUserId(userIdHeader);
    c.setUpdatedByUserId(actorUserId);
    c.setUpdatedAt(LocalDateTime.now());
    ContractEntity saved = repo.save(c);
    workflowService.syncAfterContractSaved(saved, actorUserId);
    return ContractDto.fromEntity(saved);
  }

  @PostMapping("/{id}/resend-to-employee")
  public ContractDto resendToEmployee(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    HrmAccess.requireAdminScope(role);
    ContractEntity c = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay hop dong"));
    String currentStatus = normalizeLifecycleStatus(c.getTrangThai());
    if (!"COMPLETED".equals(currentStatus)) {
      throw new BadRequestException("Chi hop dong da hoan thanh moi co the gui ky lai");
    }
    if (isBlank(c.getNguoiKyAdmin()) || c.getNgayKyAdmin() == null || isBlank(c.getChuKyAdminUrl())) {
      throw new BadRequestException("Ben cong ty chua ky hop dong nay");
    }

    c.setTrangThai("SENT_TO_EMPLOYEE");
    c.setNgayGui(LocalDateTime.now());
    c.setNguoiKyNhanVien(employeeRepo.findById(c.getNhanVienId()).map(EmployeeEntity::getTenNv).orElse(c.getNguoiKyNhanVien()));
    c.setNgayKyNhanVien(null);
    c.setChuKyNhanVienUrl(null);
    Integer actorUserId = parseUserId(userIdHeader);
    c.setUpdatedByUserId(actorUserId);
    c.setUpdatedAt(LocalDateTime.now());
    ContractEntity saved = repo.save(c);
    workflowService.syncAfterContractSaved(saved, actorUserId);
    return ContractDto.fromEntity(saved);
  }

  private void apply(ContractEntity c, UpsertContractRequest req) {
    validateDates(req);
    validateOverlappedContract(c.getId(), req);
    c.setNhanVienId(req.nhanVienId);
    c.setNgayVaoLam(req.ngayVaoLam);
    c.setNgayKetThuc(req.ngayKetThuc);
    c.setMoTa(req.moTa == null ? null : req.moTa.trim());
    c.setNgayKy(req.ngayKy);
    c.setPhongBanId(req.phongBanId);
    c.setChucVuId(req.chucVuId);
    c.setDiaDiemLamViec(req.diaDiemLamViec == null ? null : req.diaDiemLamViec.trim());
    c.setTrangThai(normalizeLifecycleStatus(req.trangThai));
    c.setNgayGui(req.ngayGui);
    c.setSignedFileUrl(req.signedFileUrl == null ? null : req.signedFileUrl.trim());
    c.setNguoiKyAdmin(trimToNull(req.nguoiKyAdmin));
    c.setNgayKyAdmin(req.ngayKyAdmin);
    c.setChuKyAdminUrl(trimToNull(req.chuKyAdminUrl));
    c.setNguoiKyNhanVien(trimToNull(req.nguoiKyNhanVien));
    c.setNgayKyNhanVien(req.ngayKyNhanVien);
    c.setChuKyNhanVienUrl(trimToNull(req.chuKyNhanVienUrl));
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
    String status = normalizeLifecycleStatus(req.trangThai);
    if ("SENT_TO_EMPLOYEE".equals(status) && req.ngayGui == null) {
      throw new BadRequestException("Hop dong da gui nhan vien phai co ngay gui");
    }
    if (("COMPANY_SIGNED".equals(status) || "SENT_TO_EMPLOYEE".equals(status) || "COMPLETED".equals(status)) && req.ngayKy == null) {
      throw new BadRequestException("Hop dong phai co ngay ky ben cong ty");
    }
    if ("COMPANY_SIGNED".equals(status) || "SENT_TO_EMPLOYEE".equals(status) || "COMPLETED".equals(status)) {
      if (isBlank(req.nguoiKyAdmin) || req.ngayKyAdmin == null) {
        throw new BadRequestException("Hop dong phai co thong tin ky cua ben cong ty");
      }
      if (isBlank(req.chuKyAdminUrl)) {
        throw new BadRequestException("Hop dong phai co chu ky cua ben cong ty");
      }
      if (req.ngayKyAdmin.isBefore(req.ngayKy)) {
        throw new BadRequestException("Ngay ky admin khong duoc truoc ngay ky hop dong");
      }
    }
    if (("SENT_TO_EMPLOYEE".equals(status) || "COMPLETED".equals(status)) && req.ngayGui != null && req.ngayGui.isBefore(req.ngayKyAdmin)) {
      throw new BadRequestException("Ngay gui khong duoc truoc ngay ky admin");
    }
    if ("COMPLETED".equals(status)) {
      if (isBlank(req.nguoiKyNhanVien) || req.ngayKyNhanVien == null) {
        throw new BadRequestException("Hop dong hoan thanh phai co thong tin ky cua nhan vien");
      }
      if (isBlank(req.chuKyNhanVienUrl)) {
        throw new BadRequestException("Hop dong hoan thanh phai co chu ky cua nhan vien");
      }
      if (req.ngayGui == null) {
        throw new BadRequestException("Hop dong hoan thanh phai co ngay gui cho nhan vien");
      }
      if (req.ngayKyNhanVien.isBefore(req.ngayGui)) {
        throw new BadRequestException("Ngay ky nhan vien khong duoc truoc ngay gui");
      }
    }
  }

  private void validateOverlappedContract(Integer currentId, UpsertContractRequest req) {
    List<ContractEntity> existing = repo.findByNhanVienIdOrderByNgayVaoLamDesc(req.nhanVienId).stream()
        .filter(contract -> currentId == null || !contract.getId().equals(currentId))
        .collect(Collectors.toList());
    if (existing.isEmpty()) {
      return;
    }

    ContractEntity latest = existing.stream()
        .max(Comparator.comparing(ContractEntity::getNgayVaoLam))
        .orElse(null);
    if (latest == null) {
      return;
    }

    if (!req.ngayVaoLam.isAfter(latest.getNgayVaoLam())) {
      throw new ConflictException("Hop dong moi phai co ngay vao lam sau hop dong gan nhat cua nhan vien");
    }

    if (req.ngayVaoLam.getDayOfMonth() != 1) {
      throw new BadRequestException("Hop dong thay the phai bat dau tu ngay dau thang moi de dong bo chuc vu va tinh luong");
    }
  }

  private String normalizeLifecycleStatus(String value) {
    String status = value == null ? "" : value.trim().toUpperCase();
    if (status.isBlank()) return "DRAFT";
    if (status.equals("DRAFT")
        || status.equals("COMPANY_SIGNED")
        || status.equals("SENT_TO_EMPLOYEE")
        || status.equals("COMPLETED")
        || status.equals("EXPIRED")
        || status.equals("TERMINATED")) {
      return status;
    }
    throw new BadRequestException("Trang thai hop dong khong hop le");
  }

  private Integer parseUserId(String userIdHeader) {
    if (userIdHeader == null || userIdHeader.isBlank()) return null;
    try {
      return Integer.valueOf(userIdHeader.trim());
    } catch (NumberFormatException e) {
      return null;
    }
  }

  private boolean isBlank(String value) {
    return value == null || value.isBlank();
  }

  private String trimToNull(String value) {
    return isBlank(value) ? null : value.trim();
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

    @NotNull
    public Integer phongBanId;

    @NotNull
    public Integer chucVuId;

    @Size(max = 255)
    public String diaDiemLamViec;

    @NotBlank
    public String trangThai;

    public LocalDateTime ngayGui;

    @Size(max = 1000)
    public String signedFileUrl;

    @Size(max = 255)
    public String nguoiKyAdmin;

    public LocalDateTime ngayKyAdmin;

    @Size(max = 2000000)
    public String chuKyAdminUrl;

    @Size(max = 255)
    public String nguoiKyNhanVien;

    public LocalDateTime ngayKyNhanVien;

    @Size(max = 2000000)
    public String chuKyNhanVienUrl;
  }

  public static class EmployeeSignContractRequest {
    @NotBlank
    @Size(max = 2000000)
    public String chuKyNhanVienUrl;

    public LocalDateTime ngayKyNhanVien;
  }

  public static class ContractDto {
    public Integer id;
    public String maHopDong;
    public Integer nhanVienId;
    public LocalDateTime ngayVaoLam;
    public LocalDateTime ngayKetThuc;
    public String moTa;
    public LocalDateTime ngayKy;
    public Integer phongBanId;
    public Integer chucVuId;
    public String diaDiemLamViec;
    public String trangThai;
    public LocalDateTime ngayGui;
    public String signedFileUrl;
    public String nguoiKyAdmin;
    public LocalDateTime ngayKyAdmin;
    public String chuKyAdminUrl;
    public String nguoiKyNhanVien;
    public LocalDateTime ngayKyNhanVien;
    public String chuKyNhanVienUrl;
    public Integer createdByUserId;
    public LocalDateTime createdAt;
    public Integer updatedByUserId;
    public LocalDateTime updatedAt;

    public static ContractDto fromEntity(ContractEntity c) {
      ContractDto dto = new ContractDto();
      dto.id = c.getId();
      dto.maHopDong = c.getMaHopDong();
      dto.nhanVienId = c.getNhanVienId();
      dto.ngayVaoLam = c.getNgayVaoLam();
      dto.ngayKetThuc = c.getNgayKetThuc();
      dto.moTa = c.getMoTa();
      dto.ngayKy = c.getNgayKy();
      dto.phongBanId = c.getPhongBanId();
      dto.chucVuId = c.getChucVuId();
      dto.diaDiemLamViec = c.getDiaDiemLamViec();
      dto.trangThai = c.getTrangThai();
      dto.ngayGui = c.getNgayGui();
      dto.signedFileUrl = c.getSignedFileUrl();
      dto.nguoiKyAdmin = c.getNguoiKyAdmin();
      dto.ngayKyAdmin = c.getNgayKyAdmin();
      dto.chuKyAdminUrl = c.getChuKyAdminUrl();
      dto.nguoiKyNhanVien = c.getNguoiKyNhanVien();
      dto.ngayKyNhanVien = c.getNgayKyNhanVien();
      dto.chuKyNhanVienUrl = c.getChuKyNhanVienUrl();
      dto.createdByUserId = c.getCreatedByUserId();
      dto.createdAt = c.getCreatedAt();
      dto.updatedByUserId = c.getUpdatedByUserId();
      dto.updatedAt = c.getUpdatedAt();
      return dto;
    }
  }
}
