package com.qlns.hrmservice.workhistory;

import com.qlns.hrmservice.web.NotFoundException;
import com.qlns.hrmservice.web.BadRequestException;
import com.qlns.hrmservice.web.ConflictException;
import java.time.LocalDateTime;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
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
@RequestMapping("/work-history")
public class WorkHistoryController {
  private static final LocalDateTime MAX_DATE = LocalDateTime.of(9999, 12, 31, 23, 59, 59);
  private final WorkHistoryRepository repo;

  public WorkHistoryController(WorkHistoryRepository repo) {
    this.repo = repo;
  }

  @GetMapping
  public Page<WorkHistoryDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, employeeId, pageable).map(WorkHistoryDto::fromEntity);
  }

  @GetMapping("/{id}")
  public WorkHistoryDto detail(@PathVariable("id") Integer id) {
    WorkHistoryEntity w = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy quá trình công tác"));
    return WorkHistoryDto.fromEntity(w);
  }

  @PostMapping
  public ResponseEntity<WorkHistoryDto> create(@Valid @RequestBody UpsertWorkHistoryRequest req) {
    WorkHistoryEntity w = new WorkHistoryEntity();
    apply(w, req);
    WorkHistoryEntity saved = repo.save(w);
    return ResponseEntity.status(HttpStatus.CREATED).body(WorkHistoryDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public WorkHistoryDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertWorkHistoryRequest req) {
    WorkHistoryEntity w = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy quá trình công tác"));
    apply(w, req);
    WorkHistoryEntity saved = repo.save(w);
    return WorkHistoryDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy quá trình công tác");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(WorkHistoryEntity w, UpsertWorkHistoryRequest req) {
    validate(req, w.getId());
    w.setNhanVienId(req.nhanVienId);
    w.setTuNgay(req.tuNgay);
    w.setDenNgay(req.denNgay);
    w.setChucVuId(req.chucVuId);
    w.setPhongBanId(req.phongBanId);
    w.setDiaDiem(req.diaDiem.trim());
    w.setMoTa(req.moTa == null ? null : req.moTa.trim());
  }

  private void validate(UpsertWorkHistoryRequest req, Integer currentId) {
    if (req.denNgay != null && req.denNgay.isBefore(req.tuNgay)) {
      throw new BadRequestException("Den ngay phai lon hon hoac bang tu ngay");
    }
    if (req.diaDiem == null || req.diaDiem.trim().isEmpty()) {
      throw new BadRequestException("Dia diem khong duoc de trong");
    }
    LocalDateTime end = req.denNgay == null ? MAX_DATE : req.denNgay;
    long overlapped = currentId == null
        ? repo.countOverlapped(req.nhanVienId, req.tuNgay, end, MAX_DATE)
        : repo.countOverlappedExcludingId(req.nhanVienId, currentId, req.tuNgay, end, MAX_DATE);
    if (overlapped > 0) {
      throw new ConflictException("Nhan vien da co qua trinh cong tac trung khoang thoi gian");
    }
  }

  public static class UpsertWorkHistoryRequest {
    @NotNull
    public Integer nhanVienId;

    @NotNull
    public LocalDateTime tuNgay;

    public LocalDateTime denNgay;

    @NotNull
    public Integer chucVuId;

    @NotNull
    public Integer phongBanId;

    @NotBlank
    @Size(max = 255)
    public String diaDiem;

    public String moTa;
  }

  public static class WorkHistoryDto {
    public Integer id;
    public Integer nhanVienId;
    public LocalDateTime tuNgay;
    public LocalDateTime denNgay;
    public Integer chucVuId;
    public Integer phongBanId;
    public String diaDiem;
    public String moTa;

    public static WorkHistoryDto fromEntity(WorkHistoryEntity w) {
      WorkHistoryDto dto = new WorkHistoryDto();
      dto.id = w.getId();
      dto.nhanVienId = w.getNhanVienId();
      dto.tuNgay = w.getTuNgay();
      dto.denNgay = w.getDenNgay();
      dto.chucVuId = w.getChucVuId();
      dto.phongBanId = w.getPhongBanId();
      dto.diaDiem = w.getDiaDiem();
      dto.moTa = w.getMoTa();
      return dto;
    }
  }
}
