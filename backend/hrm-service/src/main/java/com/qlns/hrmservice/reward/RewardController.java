package com.qlns.hrmservice.reward;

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
@RequestMapping("/rewards")
public class RewardController {
  private final RewardRepository repo;
  private final PayrollItemRepository payrollItemRepo;
  private final CodeGenerator codes;

  public RewardController(RewardRepository repo, PayrollItemRepository payrollItemRepo, CodeGenerator codes) {
    this.repo = repo;
    this.payrollItemRepo = payrollItemRepo;
    this.codes = codes;
  }

  @GetMapping
  public Page<RewardDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(RewardDto::fromEntity);
  }

  @GetMapping("/{id}")
  public RewardDto detail(@PathVariable("id") Integer id) {
    RewardEntity r = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay khen thuong"));
    return RewardDto.fromEntity(r);
  }

  @GetMapping("/next-code")
  public NextCodeDto nextCode() {
    return new NextCodeDto(codes.nextKhenThuongCode());
  }

  @PostMapping
  public ResponseEntity<RewardDto> create(@Valid @RequestBody UpsertRewardRequest req) {
    RewardEntity r = new RewardEntity();
    r.setMaKhenThuong(codes.nextKhenThuongCode());
    apply(r, req, null);
    RewardEntity saved = repo.save(r);
    return ResponseEntity.status(HttpStatus.CREATED).body(RewardDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public RewardDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertRewardRequest req) {
    RewardEntity r = repo.findById(id).orElseThrow(() -> new NotFoundException("Khong tim thay khen thuong"));
    apply(r, req, id);
    RewardEntity saved = repo.save(r);
    return RewardDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Khong tim thay khen thuong");
    }
    if (payrollItemRepo.countByLoaiAndRefId("KHEN_THUONG", id) > 0) {
      throw new ConflictException("Khen thuong dang duoc su dung trong bang luong, khong the xoa");
    }
    try {
      repo.deleteById(id);
    } catch (DataIntegrityViolationException ex) {
      throw new ConflictException("Khen thuong dang duoc su dung trong bang luong, khong the xoa");
    }
    return ResponseEntity.noContent().build();
  }

  private void apply(RewardEntity r, UpsertRewardRequest req, Integer editingId) {
    String lyDoKhenThuong = req.lyDoKhenThuong == null ? "" : req.lyDoKhenThuong.trim();
    boolean duplicate = editingId == null
        ? repo.existsByLyDoKhenThuongIgnoreCase(lyDoKhenThuong)
        : repo.existsByLyDoKhenThuongIgnoreCaseAndIdNot(lyDoKhenThuong, editingId);
    if (duplicate) {
      throw new ConflictException("Ly do khen thuong da ton tai");
    }
    r.setLyDoKhenThuong(lyDoKhenThuong);
    r.setSoTienKhenThuong(req.soTienKhenThuong);
  }

  public static class UpsertRewardRequest {
    @NotBlank
    @Size(max = 100)
    public String lyDoKhenThuong;

    @NotNull
    @Min(0)
    public Integer soTienKhenThuong;
  }

  public static class RewardDto {
    public Integer id;
    public String maKhenThuong;
    public String lyDoKhenThuong;
    public Integer soTienKhenThuong;

    public static RewardDto fromEntity(RewardEntity r) {
      RewardDto dto = new RewardDto();
      dto.id = r.getId();
      dto.maKhenThuong = r.getMaKhenThuong();
      dto.lyDoKhenThuong = r.getLyDoKhenThuong();
      dto.soTienKhenThuong = r.getSoTienKhenThuong();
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
