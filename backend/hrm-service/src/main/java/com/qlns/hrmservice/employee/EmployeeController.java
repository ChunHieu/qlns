package com.qlns.hrmservice.employee;

import com.qlns.hrmservice.contract.ContractWorkflowService;
import com.qlns.hrmservice.security.HrmAccess;
import com.qlns.hrmservice.web.NotFoundException;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;
import javax.validation.Valid;
import javax.validation.constraints.Email;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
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
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/employees")
public class EmployeeController {
  private final EmployeeRepository repo;
  private final EmployeeDegreeRepository degreeRepo;
  private final EmployeeDocumentPreviewService documentPreviewService;
  private final ContractWorkflowService contractWorkflowService;

  public EmployeeController(
      EmployeeRepository repo,
      EmployeeDegreeRepository degreeRepo,
      EmployeeDocumentPreviewService documentPreviewService,
      ContractWorkflowService contractWorkflowService
  ) {
    this.repo = repo;
    this.degreeRepo = degreeRepo;
    this.documentPreviewService = documentPreviewService;
    this.contractWorkflowService = contractWorkflowService;
  }

  @GetMapping
  public Page<EmployeeDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "phongBanId", required = false) Integer phongBanId,
      @RequestParam(value = "chucVuId", required = false) Integer chucVuId,
      @RequestParam(value = "gioiTinh", required = false) String gioiTinh,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    if (HrmAccess.isSelfOnly(role)) {
      Integer ownEmployeeId = HrmAccess.employeeIdOrThrow(nhanVienIdHeader);
      return repo.findById(ownEmployeeId)
          .map(e -> new PageImpl<>(List.of(EmployeeDto.fromEntity(e)), pageable, 1))
          .orElseGet(() -> new PageImpl<>(List.of(), pageable, 0));
    }
    return repo.search(keyword, phongBanId, chucVuId, gioiTinh, pageable).map(EmployeeDto::fromEntity);
  }

  @GetMapping("/{id}")
  public EmployeeDto detail(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, id);
    EmployeeEntity e = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    return EmployeeDto.fromEntity(e);
  }

  @GetMapping("/{id}/degrees")
  public List<EmployeeDegreeDto> listDegrees(
      @PathVariable("id") Integer employeeId,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, employeeId);
    if (!repo.existsById(employeeId)) throw new NotFoundException("Khong tim thay nhan vien");
    return degreeRepo.findByNhanVienIdOrderByIdAsc(employeeId).stream()
        .map(EmployeeDegreeDto::fromEntity)
        .collect(Collectors.toList());
  }

  @GetMapping("/next-code")
  public NextCodeDto nextCode(@RequestHeader(value = "X-Role", required = false) String role) {
    HrmAccess.requireAdminScope(role);
    return new NextCodeDto(buildEmployeeCode(nextEmployeeId()));
  }

  @PostMapping
  public ResponseEntity<EmployeeDto> create(
      @Valid @RequestBody UpsertEmployeeRequest req,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    HrmAccess.requireAdminScope(role);
    EmployeeEntity e = new EmployeeEntity();
    e.setMaNv("");
    apply(e, req);
    Integer actorUserId = parseUserId(userIdHeader);
    LocalDateTime now = LocalDateTime.now();
    e.setTrangThai("PENDING_CONTRACT");
    e.setCreatedByUserId(actorUserId);
    e.setCreatedAt(now);
    e.setUpdatedByUserId(actorUserId);
    e.setUpdatedAt(now);
    EmployeeEntity saved = repo.save(e);
    saved.setMaNv(buildEmployeeCode(saved.getId()));
    saved = repo.save(saved);
    return ResponseEntity.status(HttpStatus.CREATED).body(EmployeeDto.fromEntity(saved));
  }

  @PostMapping("/reconcile-workflow")
  public WorkflowReconcileDto reconcileWorkflow(
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    HrmAccess.requireAdminScope(role);
    ContractWorkflowService.WorkflowReconcileResult result =
        contractWorkflowService.reconcileAllEmployees(parseUserId(userIdHeader));
    return new WorkflowReconcileDto(
        result.getReconciledEmployees(),
        result.getSignedContracts(),
        result.getEmployeesWithSignedContracts(),
        result.getInferredContracts()
    );
  }

  @PostMapping(value = "/document-preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
  public EmployeeDocumentPreviewService.EmployeeDocumentPreviewResponse documentPreview(
      @RequestParam(value = "text", required = false) String text,
      @RequestParam(value = "file", required = false) MultipartFile file,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    return documentPreviewService.preview(text, file);
  }

  @PostMapping("/{id}/degrees")
  public ResponseEntity<EmployeeDegreeDto> createDegree(
      @PathVariable("id") Integer employeeId,
      @Valid @RequestBody UpsertEmployeeDegreeRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    EmployeeEntity e = repo.findById(employeeId).orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    EmployeeDegreeEntity row = new EmployeeDegreeEntity();
    row.setNhanVienId(employeeId);
    applyDegree(row, req);
    EmployeeDegreeEntity saved = degreeRepo.save(row);
    syncPrimaryDegreeToEmployee(e, employeeId);
    return ResponseEntity.status(HttpStatus.CREATED).body(EmployeeDegreeDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public EmployeeDto update(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpsertEmployeeRequest req,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-User-Id", required = false) String userIdHeader
  ) {
    HrmAccess.requireAdminScope(role);
    EmployeeEntity e = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    apply(e, req);
    e.setUpdatedByUserId(parseUserId(userIdHeader));
    e.setUpdatedAt(LocalDateTime.now());
    EmployeeEntity saved = repo.save(e);
    return EmployeeDto.fromEntity(saved);
  }

  @PutMapping("/{id}/degrees/{rowId}")
  public EmployeeDegreeDto updateDegree(
      @PathVariable("id") Integer employeeId,
      @PathVariable("rowId") Integer rowId,
      @Valid @RequestBody UpsertEmployeeDegreeRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    EmployeeEntity e = repo.findById(employeeId).orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    EmployeeDegreeEntity row = degreeRepo.findById(rowId).orElseThrow(() -> new NotFoundException("Khong tim thay bang cap nhan vien"));
    if (!employeeId.equals(row.getNhanVienId())) throw new NotFoundException("Khong tim thay bang cap nhan vien");
    applyDegree(row, req);
    EmployeeDegreeEntity saved = degreeRepo.save(row);
    syncPrimaryDegreeToEmployee(e, employeeId);
    return EmployeeDegreeDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  @Transactional
  public ResponseEntity<?> delete(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    if (!repo.existsById(id)) throw new NotFoundException("Khong tim thay nhan vien");
    degreeRepo.deleteByNhanVienId(id);
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  @DeleteMapping("/{id}/degrees/{rowId}")
  public ResponseEntity<?> deleteDegree(
      @PathVariable("id") Integer employeeId,
      @PathVariable("rowId") Integer rowId,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    EmployeeEntity e = repo.findById(employeeId).orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    EmployeeDegreeEntity row = degreeRepo.findById(rowId).orElseThrow(() -> new NotFoundException("Khong tim thay bang cap nhan vien"));
    if (!employeeId.equals(row.getNhanVienId())) throw new NotFoundException("Khong tim thay bang cap nhan vien");
    degreeRepo.delete(row);
    syncPrimaryDegreeToEmployee(e, employeeId);
    return ResponseEntity.noContent().build();
  }

  private void apply(EmployeeEntity e, UpsertEmployeeRequest req) {
    e.setTenNv(req.tenNv);
    e.setHinhAnh(req.hinhAnh);
    e.setNgaySinh(req.ngaySinh);
    e.setNoiSinh(req.noiSinh);
    e.setGioiTinh(req.gioiTinh);
    e.setDanTocId(req.danTocId);
    e.setEmail(req.email);
    e.setSdt(req.sdt);
    e.setCccd(req.cccd);
    e.setNgayCap(req.ngayCap);
    e.setNoiCap(req.noiCap);
    e.setDiaChi(req.diaChi);
    e.setTrinhDoId(req.trinhDoId);
    e.setPhongBanId(req.phongBanId);
    e.setChucVuId(req.chucVuId);
    e.setBangCapId(req.bangCapId);
    e.setChuyenMonId(req.chuyenMonId);
    e.setQuocTichId(req.quocTichId);
    e.setTonGiaoId(req.tonGiaoId);
  }

  private void applyDegree(EmployeeDegreeEntity row, UpsertEmployeeDegreeRequest req) {
    row.setBangCapId(req.bangCapId);
    row.setChuyenNganh(req.chuyenNganh);
    row.setNoiDaoTao(req.noiDaoTao);
    row.setNamTotNghiep(req.namTotNghiep);
    row.setXepLoai(req.xepLoai);
    row.setLaBangCapChinh(Boolean.TRUE.equals(req.laBangCapChinh));
  }

  private void syncPrimaryDegreeToEmployee(EmployeeEntity employee, Integer employeeId) {
    List<EmployeeDegreeEntity> rows = degreeRepo.findByNhanVienIdOrderByIdAsc(employeeId);
    if (rows.isEmpty()) return;
    EmployeeDegreeEntity primary = rows.stream()
        .filter(r -> Boolean.TRUE.equals(r.getLaBangCapChinh()))
        .findFirst()
        .orElse(rows.get(0));
    if (!primary.getBangCapId().equals(employee.getBangCapId())) {
      employee.setBangCapId(primary.getBangCapId());
      repo.save(employee);
    }
  }

  public static class UpsertEmployeeRequest {
    @NotBlank @Size(max = 100) public String tenNv;
    @Size(max = 255) public String hinhAnh;
    @NotNull public LocalDateTime ngaySinh;
    @NotBlank @Size(max = 255) public String noiSinh;
    @NotBlank @Size(max = 10) public String gioiTinh;
    @NotNull public Integer danTocId;
    @NotBlank @Email @Size(max = 255) public String email;
    @NotBlank @Size(max = 20) public String sdt;
    @NotBlank @Size(max = 20) public String cccd;
    @NotNull public LocalDateTime ngayCap;
    @NotBlank @Size(max = 255) public String noiCap;
    @NotBlank @Size(max = 255) public String diaChi;
    @NotNull public Integer trinhDoId;
    @NotNull public Integer phongBanId;
    @NotNull public Integer chucVuId;
    @NotNull public Integer bangCapId;
    @NotNull public Integer chuyenMonId;
    @NotNull public Integer quocTichId;
    @NotNull public Integer tonGiaoId;
  }

  public static class UpsertEmployeeDegreeRequest {
    @NotNull public Integer bangCapId;
    @Size(max = 255) public String chuyenNganh;
    @Size(max = 255) public String noiDaoTao;
    public Integer namTotNghiep;
    @Size(max = 100) public String xepLoai;
    public Boolean laBangCapChinh;
  }

  public static class EmployeeDto {
    public Integer id;
    public String maNv;
    public String tenNv;
    public String hinhAnh;
    public LocalDateTime ngaySinh;
    public String noiSinh;
    public String gioiTinh;
    public Integer danTocId;
    public String email;
    public String sdt;
    public String cccd;
    public LocalDateTime ngayCap;
    public String noiCap;
    public String diaChi;
    public Integer trinhDoId;
    public Integer phongBanId;
    public Integer chucVuId;
    public Integer bangCapId;
    public Integer chuyenMonId;
    public Integer quocTichId;
    public Integer tonGiaoId;
    public String trangThai;
    public Integer createdByUserId;
    public LocalDateTime createdAt;
    public Integer updatedByUserId;
    public LocalDateTime updatedAt;

    public static EmployeeDto fromEntity(EmployeeEntity e) {
      EmployeeDto d = new EmployeeDto();
      d.id = e.getId();
      d.maNv = e.getMaNv();
      d.tenNv = e.getTenNv();
      d.hinhAnh = e.getHinhAnh();
      d.ngaySinh = e.getNgaySinh();
      d.noiSinh = e.getNoiSinh();
      d.gioiTinh = e.getGioiTinh();
      d.danTocId = e.getDanTocId();
      d.email = e.getEmail();
      d.sdt = e.getSdt();
      d.cccd = e.getCccd();
      d.ngayCap = e.getNgayCap();
      d.noiCap = e.getNoiCap();
      d.diaChi = e.getDiaChi();
      d.trinhDoId = e.getTrinhDoId();
      d.phongBanId = e.getPhongBanId();
      d.chucVuId = e.getChucVuId();
      d.bangCapId = e.getBangCapId();
      d.chuyenMonId = e.getChuyenMonId();
      d.quocTichId = e.getQuocTichId();
      d.tonGiaoId = e.getTonGiaoId();
      d.trangThai = e.getTrangThai();
      d.createdByUserId = e.getCreatedByUserId();
      d.createdAt = e.getCreatedAt();
      d.updatedByUserId = e.getUpdatedByUserId();
      d.updatedAt = e.getUpdatedAt();
      return d;
    }
  }

  public static class EmployeeDegreeDto {
    public Integer id;
    public Integer nhanVienId;
    public Integer bangCapId;
    public String chuyenNganh;
    public String noiDaoTao;
    public Integer namTotNghiep;
    public String xepLoai;
    public Boolean laBangCapChinh;

    public static EmployeeDegreeDto fromEntity(EmployeeDegreeEntity e) {
      EmployeeDegreeDto d = new EmployeeDegreeDto();
      d.id = e.getId();
      d.nhanVienId = e.getNhanVienId();
      d.bangCapId = e.getBangCapId();
      d.chuyenNganh = e.getChuyenNganh();
      d.noiDaoTao = e.getNoiDaoTao();
      d.namTotNghiep = e.getNamTotNghiep();
      d.xepLoai = e.getXepLoai();
      d.laBangCapChinh = e.getLaBangCapChinh();
      return d;
    }
  }

  public static class NextCodeDto {
    public String code;
    public NextCodeDto(String code) { this.code = code; }
  }

  public static class WorkflowReconcileDto {
    public int reconciledEmployees;
    public int signedContracts;
    public int employeesWithSignedContracts;
    public int inferredContracts;

    public WorkflowReconcileDto(int reconciledEmployees, int signedContracts, int employeesWithSignedContracts, int inferredContracts) {
      this.reconciledEmployees = reconciledEmployees;
      this.signedContracts = signedContracts;
      this.employeesWithSignedContracts = employeesWithSignedContracts;
      this.inferredContracts = inferredContracts;
    }
  }

  private int nextEmployeeId() {
    Integer maxId = repo.findMaxId();
    return (maxId == null ? 0 : maxId) + 1;
  }

  private String buildEmployeeCode(Integer id) {
    int numericId = (id == null || id <= 0) ? nextEmployeeId() : id;
    return String.format("MNV%04d", numericId);
  }

  private Integer parseUserId(String userIdHeader) {
    if (userIdHeader == null || userIdHeader.isBlank()) return null;
    try {
      return Integer.valueOf(userIdHeader.trim());
    } catch (NumberFormatException e) {
      return null;
    }
  }
}
