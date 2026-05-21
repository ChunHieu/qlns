package com.qlns.hrmservice.position;

import com.qlns.hrmservice.employee.EmployeeRepository;
import com.qlns.hrmservice.payroll.PayrollRepository;
import com.qlns.hrmservice.shared.CodeGenerator;
import com.qlns.hrmservice.web.ConflictException;
import com.qlns.hrmservice.web.NotFoundException;
import com.qlns.hrmservice.workhistory.WorkHistoryRepository;
import javax.validation.Valid;
import javax.validation.constraints.Min;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/positions")
public class PositionController {
  private final PositionRepository repo;
  private final CodeGenerator codes;
  private final EmployeeRepository employeeRepo;
  private final WorkHistoryRepository workHistoryRepo;
  private final PayrollRepository payrollRepo;

  public PositionController(
      PositionRepository repo,
      CodeGenerator codes,
      EmployeeRepository employeeRepo,
      WorkHistoryRepository workHistoryRepo,
      PayrollRepository payrollRepo
  ) {
    this.repo = repo;
    this.codes = codes;
    this.employeeRepo = employeeRepo;
    this.workHistoryRepo = workHistoryRepo;
    this.payrollRepo = payrollRepo;
  }

  @GetMapping
  public Page<PositionDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(PositionDto::fromEntity);
  }

  @GetMapping("/{id}")
  public PositionDto detail(@PathVariable("id") Integer id) {
    PositionEntity p = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy chức vụ"));
    return PositionDto.fromEntity(p);
  }

  @GetMapping("/next-code")
  public NextCodeDto nextCode() {
    return new NextCodeDto(codes.nextChucVuCode());
  }

  @PostMapping
  public ResponseEntity<PositionDto> create(@Valid @RequestBody UpsertPositionRequest req) {
    PositionEntity p = new PositionEntity();
    p.setMaChucVu(codes.nextChucVuCode());
    apply(p, req);
    PositionEntity saved = repo.save(p);
    return ResponseEntity.status(HttpStatus.CREATED).body(PositionDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public PositionDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertPositionRequest req) {
    PositionEntity p = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy chức vụ"));
    apply(p, req);
    PositionEntity saved = repo.save(p);
    return PositionDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy chức vụ");
    }

    long usedByEmployees = employeeRepo.countByChucVuId(id);
    if (usedByEmployees > 0) {
      throw new ConflictException("Không thể xoá chức vụ vì đang có " + usedByEmployees + " nhân viên đang dùng chức vụ này");
    }

    long usedByWorkHistory = workHistoryRepo.countByChucVuId(id);
    if (usedByWorkHistory > 0) {
      throw new ConflictException("Không thể xoá chức vụ vì đã có " + usedByWorkHistory + " bản ghi quá trình công tác tham chiếu chức vụ này");
    }

    long usedByPayroll = payrollRepo.countByChucVuId(id);
    if (usedByPayroll > 0) {
      throw new ConflictException("Không thể xoá chức vụ vì đã có " + usedByPayroll + " bảng lương tham chiếu chức vụ này");
    }

    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(PositionEntity p, UpsertPositionRequest req) {
    p.setTenChucVu(req.tenChucVu);
    p.setLuongCoBan(req.luongCoBan);
    p.setMoTa(req.moTa);
  }

  public static class UpsertPositionRequest {
    @NotBlank
    @Size(max = 100)
    public String tenChucVu;

    @NotNull
    @Min(0)
    public Integer luongCoBan;

    public String moTa;
  }

  public static class PositionDto {
    public Integer id;
    public String maChucVu;
    public String tenChucVu;
    public Integer luongCoBan;
    public String moTa;

    public static PositionDto fromEntity(PositionEntity p) {
      PositionDto dto = new PositionDto();
      dto.id = p.getId();
      dto.maChucVu = p.getMaChucVu();
      dto.tenChucVu = p.getTenChucVu();
      dto.luongCoBan = p.getLuongCoBan();
      dto.moTa = p.getMoTa();
      return dto;
    }
  }

  public static class NextCodeDto {
    public String code;

    public NextCodeDto(String code) {
      this.code = code;
    }
  }
}
