package com.qlns.hrmservice.workhistory;

import com.qlns.hrmservice.contract.ContractRepository;
import com.qlns.hrmservice.employee.EmployeeEntity;
import com.qlns.hrmservice.employee.EmployeeRepository;
import com.qlns.hrmservice.security.HrmAccess;
import com.qlns.hrmservice.web.NotFoundException;
import com.qlns.hrmservice.web.BadRequestException;
import com.qlns.hrmservice.web.ConflictException;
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
@RequestMapping("/work-history")
public class WorkHistoryController {
  private static final LocalDateTime MAX_DATE = LocalDateTime.of(9999, 12, 31, 23, 59, 59);
  private final WorkHistoryRepository repo;
  private final EmployeeRepository employeeRepo;
  private final ContractRepository contractRepo;

  public WorkHistoryController(
      WorkHistoryRepository repo,
      EmployeeRepository employeeRepo,
      ContractRepository contractRepo
  ) {
    this.repo = repo;
    this.employeeRepo = employeeRepo;
    this.contractRepo = contractRepo;
  }

  @GetMapping
  public Page<WorkHistoryDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    Integer scopedEmployeeId = HrmAccess.scopedEmployeeId(role, nhanVienIdHeader, employeeId);
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, scopedEmployeeId, pageable).map(WorkHistoryDto::fromEntity);
  }

  @GetMapping("/{id}")
  public WorkHistoryDto detail(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    WorkHistoryEntity w = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy quá trình công tác"));
    HrmAccess.requireCanAccessEmployee(role, nhanVienIdHeader, w.getNhanVienId());
    return WorkHistoryDto.fromEntity(w);
  }

  @PostMapping
  @Transactional
  public ResponseEntity<WorkHistoryDto> create(
      @Valid @RequestBody UpsertWorkHistoryRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    WorkHistoryEntity w = new WorkHistoryEntity();
    apply(w, req);
    WorkHistoryEntity saved = repo.save(w);
    syncCurrentEmployeePosition(req);
    return ResponseEntity.status(HttpStatus.CREATED).body(WorkHistoryDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  @Transactional
  public WorkHistoryDto update(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpsertWorkHistoryRequest req,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    WorkHistoryEntity w = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy quá trình công tác"));
    apply(w, req);
    WorkHistoryEntity saved = repo.save(w);
    syncCurrentEmployeePosition(req);
    return WorkHistoryDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(
      @PathVariable("id") Integer id,
      @RequestHeader(value = "X-Role", required = false) String role
  ) {
    HrmAccess.requireAdminScope(role);
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy quá trình công tác");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(WorkHistoryEntity w, UpsertWorkHistoryRequest req) {
    validate(req, w.getId());
    w.setNhanVienId(req.nhanVienId);
    w.setHopDongId(req.hopDongId);
    w.setTuNgay(req.tuNgay);
    w.setDenNgay(req.denNgay);
    w.setChucVuId(req.chucVuId);
    w.setPhongBanId(req.phongBanId);
    w.setDiaDiem(req.diaDiem.trim());
    w.setMoTa(req.moTa == null ? null : req.moTa.trim());
  }

  private void validate(UpsertWorkHistoryRequest req, Integer currentId) {
    if (req.denNgay != null && req.denNgay.isBefore(req.tuNgay)) {
      throw new BadRequestException("Đến ngày phải lớn hơn hoặc bằng từ ngày");
    }
    if (req.diaDiem == null || req.diaDiem.trim().isEmpty()) {
      throw new BadRequestException("Địa điểm không được để trống");
    }
    validateContractCoverage(req);
    LocalDateTime end = req.denNgay == null ? MAX_DATE : req.denNgay;
    long overlapped = currentId == null
        ? repo.countOverlapped(req.nhanVienId, req.tuNgay, end, MAX_DATE)
        : repo.countOverlappedExcludingId(req.nhanVienId, currentId, req.tuNgay, end, MAX_DATE);
    if (overlapped > 0) {
      throw new ConflictException("Nhan vien da co qua trinh cong tac trung khoang thoi gian");
    }
    EmployeeEntity employee = employeeRepo.findById(req.nhanVienId)
        .orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    if (isEffectiveNow(req)
        && (!req.phongBanId.equals(employee.getPhongBanId()) || !req.chucVuId.equals(employee.getChucVuId()))
        && !Boolean.TRUE.equals(req.syncEmployeeCurrentPosition)) {
      throw new ConflictException(
          "Phong ban hoac chuc vu hien tai khong khop voi ho so nhan vien. Hay dong bo ho so hoac nhap lai cho dung"
      );
    }
  }

  private void validateContractCoverage(UpsertWorkHistoryRequest req) {
    if (!contractRepo.existsByNhanVienId(req.nhanVienId)) {
      throw new ConflictException(
          "Nhân viên chưa có hợp đồng. Vui lòng tạo hợp đồng trước khi thêm quá trình công tác"
      );
    }
    if (req.denNgay == null) {
      throw new BadRequestException(
          "Vui lòng nhập đến ngày để kiểm tra thời gian quá trình công tác có nằm trong hợp đồng"
      );
    }
    boolean covered = contractRepo
        .existsByNhanVienIdAndTrangThaiAndNgayKyLessThanEqualAndNgayKetThucGreaterThanEqual(
            req.nhanVienId,
            "SIGNED",
            req.tuNgay,
            req.denNgay
        );
    if (!covered) {
      throw new ConflictException(
          "Thời gian quá trình công tác phải nằm hoàn toàn trong thời hạn một hợp đồng của nhân viên"
      );
    }
  }

  private boolean isEffectiveNow(UpsertWorkHistoryRequest req) {
    java.time.LocalDate today = java.time.LocalDate.now();
    return !req.tuNgay.toLocalDate().isAfter(today)
        && (req.denNgay == null || !req.denNgay.toLocalDate().isBefore(today));
  }

  private void syncCurrentEmployeePosition(UpsertWorkHistoryRequest req) {
    if (!isEffectiveNow(req) || !Boolean.TRUE.equals(req.syncEmployeeCurrentPosition)) return;
    EmployeeEntity employee = employeeRepo.findById(req.nhanVienId)
        .orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    employee.setPhongBanId(req.phongBanId);
    employee.setChucVuId(req.chucVuId);
    employeeRepo.save(employee);
  }

  public static class UpsertWorkHistoryRequest {
    @NotNull
    public Integer nhanVienId;

    public Integer hopDongId;

    @NotNull
    public LocalDateTime tuNgay;

    public LocalDateTime denNgay;

    @NotNull
    public Integer chucVuId;

    @NotNull
    public Integer phongBanId;

    @NotBlank
    @Size(max = 255)
    public String diaDiem;

    public String moTa;

    public Boolean syncEmployeeCurrentPosition;
  }

  public static class WorkHistoryDto {
    public Integer id;
    public Integer nhanVienId;
    public Integer hopDongId;
    public LocalDateTime tuNgay;
    public LocalDateTime denNgay;
    public Integer chucVuId;
    public Integer phongBanId;
    public String diaDiem;
    public String moTa;

    public static WorkHistoryDto fromEntity(WorkHistoryEntity w) {
      WorkHistoryDto dto = new WorkHistoryDto();
      dto.id = w.getId();
      dto.nhanVienId = w.getNhanVienId();
      dto.hopDongId = w.getHopDongId();
      dto.tuNgay = w.getTuNgay();
      dto.denNgay = w.getDenNgay();
      dto.chucVuId = w.getChucVuId();
      dto.phongBanId = w.getPhongBanId();
      dto.diaDiem = w.getDiaDiem();
      dto.moTa = w.getMoTa();
      return dto;
    }
  }
}
