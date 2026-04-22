package com.qlns.hrmservice.department;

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
@RequestMapping("/departments")
public class DepartmentController {
  private final DepartmentRepository repo;

  public DepartmentController(DepartmentRepository repo) {
    this.repo = repo;
  }

  @GetMapping
  public Page<DepartmentDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(DepartmentDto::fromEntity);
  }

  @GetMapping("/{id}")
  public DepartmentDto detail(@PathVariable("id") Integer id) {
    DepartmentEntity d = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy phòng ban"));
    return DepartmentDto.fromEntity(d);
  }

  @PostMapping
  public ResponseEntity<DepartmentDto> create(@Valid @RequestBody UpsertDepartmentRequest req) {
    DepartmentEntity d = new DepartmentEntity();
    apply(d, req);
    DepartmentEntity saved = repo.save(d);
    return ResponseEntity.status(HttpStatus.CREATED).body(DepartmentDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public DepartmentDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertDepartmentRequest req) {
    DepartmentEntity d = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy phòng ban"));
    apply(d, req);
    DepartmentEntity saved = repo.save(d);
    return DepartmentDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy phòng ban");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(DepartmentEntity d, UpsertDepartmentRequest req) {
    d.setMaPhongBan(req.maPhongBan);
    d.setTenPhongBan(req.tenPhongBan);
  }

  public static class UpsertDepartmentRequest {
    @NotBlank
    public String maPhongBan;

    @NotBlank
    @Size(max = 100)
    public String tenPhongBan;
  }

  public static class DepartmentDto {
    public Integer id;
    public String maPhongBan;
    public String tenPhongBan;

    public static DepartmentDto fromEntity(DepartmentEntity d) {
      DepartmentDto dto = new DepartmentDto();
      dto.id = d.getId();
      dto.maPhongBan = d.getMaPhongBan();
      dto.tenPhongBan = d.getTenPhongBan();
      return dto;
    }
  }
}

