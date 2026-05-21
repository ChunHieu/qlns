package com.qlns.hrmservice.specialty;

import com.qlns.hrmservice.employee.EmployeeRepository;
import com.qlns.hrmservice.shared.CodeGenerator;
import com.qlns.hrmservice.web.ConflictException;
import com.qlns.hrmservice.web.NotFoundException;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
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
@RequestMapping("/specializations")
public class SpecialtyController {
  private final SpecialtyRepository repo;
  private final CodeGenerator codes;
  private final EmployeeRepository employeeRepo;

  public SpecialtyController(SpecialtyRepository repo, CodeGenerator codes, EmployeeRepository employeeRepo) {
    this.repo = repo;
    this.codes = codes;
    this.employeeRepo = employeeRepo;
  }

  @GetMapping
  public Page<SpecialtyDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(SpecialtyDto::fromEntity);
  }

  @GetMapping("/{id}")
  public SpecialtyDto detail(@PathVariable("id") Integer id) {
    SpecialtyEntity s = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy chuyên môn"));
    return SpecialtyDto.fromEntity(s);
  }

  @GetMapping("/next-code")
  public NextCodeDto nextCode() {
    return new NextCodeDto(codes.nextChuyenMonCode());
  }

  @PostMapping
  public ResponseEntity<SpecialtyDto> create(@Valid @RequestBody UpsertSpecialtyRequest req) {
    SpecialtyEntity s = new SpecialtyEntity();
    s.setMaChuyenMon(codes.nextChuyenMonCode());
    s.setTenChuyenMon(req.tenChuyenMon);
    SpecialtyEntity saved = repo.save(s);
    return ResponseEntity.status(HttpStatus.CREATED).body(SpecialtyDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public SpecialtyDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertSpecialtyRequest req) {
    SpecialtyEntity s = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy chuyên môn"));
    s.setTenChuyenMon(req.tenChuyenMon);
    SpecialtyEntity saved = repo.save(s);
    return SpecialtyDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy chuyên môn");
    }
    long used = employeeRepo.countByChuyenMonId(id);
    if (used > 0) {
      throw new ConflictException("Không thể xoá chuyên môn vì đang có " + used + " nhân viên thuộc chuyên môn này");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  public static class UpsertSpecialtyRequest {
    @NotBlank
    @Size(max = 100)
    public String tenChuyenMon;
  }

  public static class SpecialtyDto {
    public Integer id;
    public String maChuyenMon;
    public String tenChuyenMon;

    public static SpecialtyDto fromEntity(SpecialtyEntity s) {
      SpecialtyDto dto = new SpecialtyDto();
      dto.id = s.getId();
      dto.maChuyenMon = s.getMaChuyenMon();
      dto.tenChuyenMon = s.getTenChuyenMon();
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
