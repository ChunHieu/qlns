package com.qlns.hrmservice.religion;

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
@RequestMapping("/religions")
public class ReligionController {
  private final ReligionRepository repo;
  private final CodeGenerator codes;
  private final EmployeeRepository employeeRepo;

  public ReligionController(ReligionRepository repo, CodeGenerator codes, EmployeeRepository employeeRepo) {
    this.repo = repo;
    this.codes = codes;
    this.employeeRepo = employeeRepo;
  }

  @GetMapping
  public Page<ReligionDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(ReligionDto::fromEntity);
  }

  @GetMapping("/{id}")
  public ReligionDto detail(@PathVariable("id") Integer id) {
    ReligionEntity r = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy tôn giáo"));
    return ReligionDto.fromEntity(r);
  }

  @PostMapping
  public ResponseEntity<ReligionDto> create(@Valid @RequestBody UpsertReligionRequest req) {
    ReligionEntity r = new ReligionEntity();
    r.setMaTonGiao(codes.nextTonGiaoCode());
    r.setTenTonGiao(req.tenTonGiao);
    ReligionEntity saved = repo.save(r);
    return ResponseEntity.status(HttpStatus.CREATED).body(ReligionDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public ReligionDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertReligionRequest req) {
    ReligionEntity r = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy tôn giáo"));
    r.setTenTonGiao(req.tenTonGiao);
    ReligionEntity saved = repo.save(r);
    return ReligionDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy tôn giáo");
    }
    long used = employeeRepo.countByTonGiaoId(id);
    if (used > 0) {
      throw new ConflictException("Không thể xoá tôn giáo vì đang có " + used + " nhân viên thuộc tôn giáo này");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  public static class UpsertReligionRequest {
    @NotBlank
    @Size(max = 100)
    public String tenTonGiao;
  }

  public static class ReligionDto {
    public Integer id;
    public String maTonGiao;
    public String tenTonGiao;

    public static ReligionDto fromEntity(ReligionEntity r) {
      ReligionDto dto = new ReligionDto();
      dto.id = r.getId();
      dto.maTonGiao = r.getMaTonGiao();
      dto.tenTonGiao = r.getTenTonGiao();
      return dto;
    }
  }
}
