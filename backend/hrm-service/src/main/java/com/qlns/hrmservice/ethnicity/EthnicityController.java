package com.qlns.hrmservice.ethnicity;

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
@RequestMapping("/ethnicities")
public class EthnicityController {
  private final EthnicityRepository repo;
  private final CodeGenerator codes;
  private final EmployeeRepository employeeRepo;

  public EthnicityController(EthnicityRepository repo, CodeGenerator codes, EmployeeRepository employeeRepo) {
    this.repo = repo;
    this.codes = codes;
    this.employeeRepo = employeeRepo;
  }

  @GetMapping
  public Page<EthnicityDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(EthnicityDto::fromEntity);
  }

  @GetMapping("/{id}")
  public EthnicityDto detail(@PathVariable("id") Integer id) {
    EthnicityEntity e = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy dân tộc"));
    return EthnicityDto.fromEntity(e);
  }

  @PostMapping
  public ResponseEntity<EthnicityDto> create(@Valid @RequestBody UpsertEthnicityRequest req) {
    EthnicityEntity e = new EthnicityEntity();
    e.setMaDanToc(codes.nextDanTocCode());
    e.setTenDanToc(req.tenDanToc);
    EthnicityEntity saved = repo.save(e);
    return ResponseEntity.status(HttpStatus.CREATED).body(EthnicityDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public EthnicityDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertEthnicityRequest req) {
    EthnicityEntity e = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy dân tộc"));
    e.setTenDanToc(req.tenDanToc);
    EthnicityEntity saved = repo.save(e);
    return EthnicityDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy dân tộc");
    }
    long used = employeeRepo.countByDanTocId(id);
    if (used > 0) {
      throw new ConflictException("Không thể xoá dân tộc vì đang có " + used + " nhân viên thuộc dân tộc này");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  public static class UpsertEthnicityRequest {
    @NotBlank
    @Size(max = 100)
    public String tenDanToc;
  }

  public static class EthnicityDto {
    public Integer id;
    public String maDanToc;
    public String tenDanToc;

    public static EthnicityDto fromEntity(EthnicityEntity e) {
      EthnicityDto dto = new EthnicityDto();
      dto.id = e.getId();
      dto.maDanToc = e.getMaDanToc();
      dto.tenDanToc = e.getTenDanToc();
      return dto;
    }
  }
}
