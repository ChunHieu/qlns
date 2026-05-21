package com.qlns.hrmservice.deduction;

import com.qlns.hrmservice.payroll.PayrollItemRepository;
import com.qlns.hrmservice.shared.CodeGenerator;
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
@RequestMapping("/deductions")
public class DeductionController {
  private final DeductionRepository repo;
  private final PayrollItemRepository payrollItemRepo;
  private final CodeGenerator codes;

  public DeductionController(DeductionRepository repo, PayrollItemRepository payrollItemRepo, CodeGenerator codes) {
    this.repo = repo;
    this.payrollItemRepo = payrollItemRepo;
    this.codes = codes;
  }

  @GetMapping
  public Page<DeductionDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(DeductionDto::fromEntity);
  }

  @GetMapping("/{id}")
  public DeductionDto detail(@PathVariable("id") Integer id) {
    DeductionEntity d = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay khoan tru"));
    return DeductionDto.fromEntity(d);
  }

  @PostMapping
  public ResponseEntity<DeductionDto> create(@Valid @RequestBody UpsertDeductionRequest req) {
    DeductionEntity d = new DeductionEntity();
    d.setMaKhoanTru(codes.nextKhoanTruCode());
    apply(d, req, null);
    DeductionEntity saved = repo.save(d);
    return ResponseEntity.status(HttpStatus.CREATED).body(DeductionDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public DeductionDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertDeductionRequest req) {
    DeductionEntity d = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay khoan tru"));
    apply(d, req, id);
    DeductionEntity saved = repo.save(d);
    return DeductionDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Khong tim thay khoan tru");
    }
    if (payrollItemRepo.countByLoaiAndRefId("KHOAN_TRU", id) > 0) {
      throw new ConflictException("Khoan tru dang duoc su dung trong bang luong, khong the xoa");
    }
    try {
      repo.deleteById(id);
    } catch (DataIntegrityViolationException ex) {
      throw new ConflictException("Khoan tru dang duoc su dung trong bang luong, khong the xoa");
    }
    return ResponseEntity.noContent().build();
  }

  private void apply(DeductionEntity d, UpsertDeductionRequest req, Integer editingId) {
    String tenKhoanTru = req.tenKhoanTru == null ? "" : req.tenKhoanTru.trim();
    boolean duplicate = editingId == null
        ? repo.existsByTenKhoanTruIgnoreCase(tenKhoanTru)
        : repo.existsByTenKhoanTruIgnoreCaseAndIdNot(tenKhoanTru, editingId);
    if (duplicate) {
      throw new ConflictException("Ten khoan tru da ton tai");
    }
    d.setTenKhoanTru(tenKhoanTru);
    d.setSoTien(req.soTien);
  }

  public static class UpsertDeductionRequest {
    @NotBlank
    @Size(max = 100)
    public String tenKhoanTru;

    @NotNull
    @Min(0)
    public Integer soTien;
  }

  public static class DeductionDto {
    public Integer id;
    public String maKhoanTru;
    public String tenKhoanTru;
    public Integer soTien;

    public static DeductionDto fromEntity(DeductionEntity d) {
      DeductionDto dto = new DeductionDto();
      dto.id = d.getId();
      dto.maKhoanTru = d.getMaKhoanTru();
      dto.tenKhoanTru = d.getTenKhoanTru();
      dto.soTien = d.getSoTien();
      return dto;
    }
  }
}
