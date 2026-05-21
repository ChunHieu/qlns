package com.qlns.hrmservice.allowance;

import com.qlns.hrmservice.payroll.PayrollItemRepository;
import com.qlns.hrmservice.web.ConflictException;
import com.qlns.hrmservice.web.NotFoundException;
import javax.validation.Valid;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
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
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/allowances")
public class AllowanceController {
  private final AllowanceRepository repo;
  private final PayrollItemRepository payrollItemRepo;

  public AllowanceController(AllowanceRepository repo, PayrollItemRepository payrollItemRepo) {
    this.repo = repo;
    this.payrollItemRepo = payrollItemRepo;
  }

  @GetMapping
  public Page<AllowanceDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(AllowanceDto::fromEntity);
  }

  @GetMapping("/{id}")
  public AllowanceDto detail(@PathVariable("id") Integer id) {
    AllowanceEntity a = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay phu cap"));
    return AllowanceDto.fromEntity(a);
  }

  @PostMapping
  public ResponseEntity<AllowanceDto> create(@Valid @RequestBody UpsertAllowanceRequest req) {
    AllowanceEntity a = new AllowanceEntity();
    apply(a, req, null);
    AllowanceEntity saved = repo.save(a);
    return ResponseEntity.status(HttpStatus.CREATED).body(AllowanceDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public AllowanceDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertAllowanceRequest req) {
    AllowanceEntity a = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay phu cap"));
    apply(a, req, id);
    AllowanceEntity saved = repo.save(a);
    return AllowanceDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Khong tim thay phu cap");
    }
    if (payrollItemRepo.countByLoaiAndRefId("PHU_CAP", id) > 0) {
      throw new ConflictException("Phu cap dang duoc su dung trong bang luong, khong the xoa");
    }
    try {
      repo.deleteById(id);
    } catch (DataIntegrityViolationException ex) {
      throw new ConflictException("Phu cap dang duoc su dung trong bang luong, khong the xoa");
    }
    return ResponseEntity.noContent().build();
  }

  private void apply(AllowanceEntity a, UpsertAllowanceRequest req, Integer editingId) {
    String tenPhuCap = req.tenPhuCap == null ? "" : req.tenPhuCap.trim();
    boolean duplicate = editingId == null
        ? repo.existsByTenPhuCapIgnoreCase(tenPhuCap)
        : repo.existsByTenPhuCapIgnoreCaseAndIdNot(tenPhuCap, editingId);
    if (duplicate) {
      throw new ConflictException("Ten phu cap da ton tai");
    }
    a.setTenPhuCap(tenPhuCap);
    a.setSoTienPhuCap(req.soTienPhuCap);
  }

  public static class UpsertAllowanceRequest {
    @NotBlank
    @Size(max = 100)
    public String tenPhuCap;

    @NotNull
    @Min(0)
    public Integer soTienPhuCap;
  }

  public static class AllowanceDto {
    public Integer id;
    public String tenPhuCap;
    public Integer soTienPhuCap;

    public static AllowanceDto fromEntity(AllowanceEntity a) {
      AllowanceDto dto = new AllowanceDto();
      dto.id = a.getId();
      dto.tenPhuCap = a.getTenPhuCap();
      dto.soTienPhuCap = a.getSoTienPhuCap();
      return dto;
    }
  }
}
