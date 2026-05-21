package com.qlns.hrmservice.nationality;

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
@RequestMapping("/nationalities")
public class NationalityController {
  private final NationalityRepository repo;
  private final CodeGenerator codes;
  private final EmployeeRepository employeeRepo;

  public NationalityController(NationalityRepository repo, CodeGenerator codes, EmployeeRepository employeeRepo) {
    this.repo = repo;
    this.codes = codes;
    this.employeeRepo = employeeRepo;
  }

  @GetMapping
  public Page<NationalityDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(NationalityDto::fromEntity);
  }

  @GetMapping("/{id}")
  public NationalityDto detail(@PathVariable("id") Integer id) {
    NationalityEntity n = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy quốc tịch"));
    return NationalityDto.fromEntity(n);
  }

  @PostMapping
  public ResponseEntity<NationalityDto> create(@Valid @RequestBody UpsertNationalityRequest req) {
    NationalityEntity n = new NationalityEntity();
    n.setMaQuocTich(codes.nextQuocTichCode());
    n.setTenQuocTich(req.tenQuocTich);
    NationalityEntity saved = repo.save(n);
    return ResponseEntity.status(HttpStatus.CREATED).body(NationalityDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public NationalityDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertNationalityRequest req) {
    NationalityEntity n = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy quốc tịch"));
    n.setTenQuocTich(req.tenQuocTich);
    NationalityEntity saved = repo.save(n);
    return NationalityDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy quốc tịch");
    }
    long used = employeeRepo.countByQuocTichId(id);
    if (used > 0) {
      throw new ConflictException("Không thể xoá quốc tịch vì đang có " + used + " nhân viên thuộc quốc tịch này");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  public static class UpsertNationalityRequest {
    @NotBlank
    @Size(max = 100)
    public String tenQuocTich;
  }

  public static class NationalityDto {
    public Integer id;
    public String maQuocTich;
    public String tenQuocTich;

    public static NationalityDto fromEntity(NationalityEntity n) {
      NationalityDto dto = new NationalityDto();
      dto.id = n.getId();
      dto.maQuocTich = n.getMaQuocTich();
      dto.tenQuocTich = n.getTenQuocTich();
      return dto;
    }
  }
}
