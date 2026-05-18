package com.qlns.hrmservice.worktime;

import com.qlns.hrmservice.web.NotFoundException;
import javax.validation.Valid;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotNull;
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
@RequestMapping("/work-time")
public class WorkTimeController {
  private final WorkTimeRepository repo;

  public WorkTimeController(WorkTimeRepository repo) {
    this.repo = repo;
  }

  @GetMapping
  public Page<WorkTimeDto> list(
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(employeeId, pageable).map(WorkTimeDto::fromEntity);
  }

  @GetMapping("/{id}")
  public WorkTimeDto detail(@PathVariable("id") Integer id) {
    WorkTimeEntity w = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy thời gian làm việc"));
    return WorkTimeDto.fromEntity(w);
  }

  @PostMapping
  public ResponseEntity<WorkTimeDto> create(@Valid @RequestBody UpsertWorkTimeRequest req) {
    WorkTimeEntity w = new WorkTimeEntity();
    apply(w, req);
    WorkTimeEntity saved = repo.save(w);
    return ResponseEntity.status(HttpStatus.CREATED).body(WorkTimeDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public WorkTimeDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertWorkTimeRequest req) {
    WorkTimeEntity w = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy thời gian làm việc"));
    apply(w, req);
    WorkTimeEntity saved = repo.save(w);
    return WorkTimeDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy thời gian làm việc");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(WorkTimeEntity w, UpsertWorkTimeRequest req) {
    w.setNhanVienId(req.nhanVienId);
    w.setSoNgayCong(req.soNgayCong);
    w.setThangNam(req.thangNam);
  }

  public static class UpsertWorkTimeRequest {
    @NotNull
    public Integer nhanVienId;

    @NotNull
    @Min(0)
    public Integer soNgayCong;

    public String thangNam;
  }

  public static class WorkTimeDto {
    public Integer id;
    public Integer nhanVienId;
    public Integer soNgayCong;
    public String thangNam;

    public static WorkTimeDto fromEntity(WorkTimeEntity w) {
      WorkTimeDto dto = new WorkTimeDto();
      dto.id = w.getId();
      dto.nhanVienId = w.getNhanVienId();
      dto.soNgayCong = w.getSoNgayCong();
      dto.thangNam = w.getThangNam();
      return dto;
    }
  }
}

