package com.qlns.hrmservice.degree;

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
@RequestMapping("/degrees")
public class DegreeController {
  private final DegreeRepository repo;
  private final CodeGenerator codes;
  private final EmployeeRepository employeeRepo;

  public DegreeController(DegreeRepository repo, CodeGenerator codes, EmployeeRepository employeeRepo) {
    this.repo = repo;
    this.codes = codes;
    this.employeeRepo = employeeRepo;
  }

  @GetMapping
  public Page<DegreeDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(DegreeDto::fromEntity);
  }

  @GetMapping("/{id}")
  public DegreeDto detail(@PathVariable("id") Integer id) {
    DegreeEntity d = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy bằng cấp"));
    return DegreeDto.fromEntity(d);
  }

  @GetMapping("/next-code")
  public NextCodeDto nextCode() {
    return new NextCodeDto(codes.nextBangCapCode());
  }

  @PostMapping
  public ResponseEntity<DegreeDto> create(@Valid @RequestBody UpsertDegreeRequest req) {
    DegreeEntity d = new DegreeEntity();
    d.setMaBangCap(codes.nextBangCapCode());
    d.setTenBangCap(req.tenBangCap);
    DegreeEntity saved = repo.save(d);
    return ResponseEntity.status(HttpStatus.CREATED).body(DegreeDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public DegreeDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertDegreeRequest req) {
    DegreeEntity d = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy bằng cấp"));
    d.setTenBangCap(req.tenBangCap);
    DegreeEntity saved = repo.save(d);
    return DegreeDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy bằng cấp");
    }
    long used = employeeRepo.countByBangCapId(id);
    if (used > 0) {
      throw new ConflictException("Không thể xoá bằng cấp vì đang có " + used + " nhân viên đang sử dụng bằng cấp này");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  public static class UpsertDegreeRequest {
    @NotBlank
    @Size(max = 100)
    public String tenBangCap;
  }

  public static class DegreeDto {
    public Integer id;
    public String maBangCap;
    public String tenBangCap;

    public static DegreeDto fromEntity(DegreeEntity d) {
      DegreeDto dto = new DegreeDto();
      dto.id = d.getId();
      dto.maBangCap = d.getMaBangCap();
      dto.tenBangCap = d.getTenBangCap();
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

