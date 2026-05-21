package com.qlns.hrmservice.education;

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
@RequestMapping("/education-levels")
public class EducationLevelController {
  private final EducationLevelRepository repo;
  private final CodeGenerator codes;
  private final EmployeeRepository employeeRepo;

  public EducationLevelController(EducationLevelRepository repo, CodeGenerator codes, EmployeeRepository employeeRepo) {
    this.repo = repo;
    this.codes = codes;
    this.employeeRepo = employeeRepo;
  }

  @GetMapping
  public Page<EducationLevelDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(EducationLevelDto::fromEntity);
  }

  @GetMapping("/{id}")
  public EducationLevelDto detail(@PathVariable("id") Integer id) {
    EducationLevelEntity e = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy trình độ"));
    return EducationLevelDto.fromEntity(e);
  }

  @GetMapping("/next-code")
  public NextCodeDto nextCode() {
    return new NextCodeDto(codes.nextTrinhDoCode());
  }

  @PostMapping
  public ResponseEntity<EducationLevelDto> create(@Valid @RequestBody UpsertEducationLevelRequest req) {
    EducationLevelEntity e = new EducationLevelEntity();
    e.setMaTrinhDo(codes.nextTrinhDoCode());
    e.setTenTrinhDo(req.tenTrinhDo);
    EducationLevelEntity saved = repo.save(e);
    return ResponseEntity.status(HttpStatus.CREATED).body(EducationLevelDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public EducationLevelDto update(
      @PathVariable("id") Integer id,
      @Valid @RequestBody UpsertEducationLevelRequest req
  ) {
    EducationLevelEntity e = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy trình độ"));
    e.setTenTrinhDo(req.tenTrinhDo);
    EducationLevelEntity saved = repo.save(e);
    return EducationLevelDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy trình độ");
    }
    long used = employeeRepo.countByTrinhDoId(id);
    if (used > 0) {
      throw new ConflictException("Không thể xoá trình độ vì đang có " + used + " nhân viên thuộc trình độ này");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  public static class UpsertEducationLevelRequest {
    @NotBlank
    @Size(max = 100)
    public String tenTrinhDo;
  }

  public static class EducationLevelDto {
    public Integer id;
    public String maTrinhDo;
    public String tenTrinhDo;

    public static EducationLevelDto fromEntity(EducationLevelEntity e) {
      EducationLevelDto dto = new EducationLevelDto();
      dto.id = e.getId();
      dto.maTrinhDo = e.getMaTrinhDo();
      dto.tenTrinhDo = e.getTenTrinhDo();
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
