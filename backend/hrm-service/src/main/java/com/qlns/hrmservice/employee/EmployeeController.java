package com.qlns.hrmservice.employee;

import com.qlns.hrmservice.shared.CodeGenerator;
import com.qlns.hrmservice.web.NotFoundException;
import java.time.LocalDateTime;
import javax.validation.Valid;
import javax.validation.constraints.Email;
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
@RequestMapping("/employees")
public class EmployeeController {
  private final EmployeeRepository repo;
  private final CodeGenerator codes;

  public EmployeeController(EmployeeRepository repo, CodeGenerator codes) {
    this.repo = repo;
    this.codes = codes;
  }

  @GetMapping
  public Page<EmployeeDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, pageable).map(EmployeeDto::fromEntity);
  }

  @GetMapping("/{id}")
  public EmployeeDto detail(@PathVariable("id") Integer id) {
    EmployeeEntity e = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy nhân viên"));
    return EmployeeDto.fromEntity(e);
  }

  @GetMapping("/next-code")
  public NextCodeDto nextCode() {
    return new NextCodeDto(codes.nextNhanVienCode());
  }

  @PostMapping
  public ResponseEntity<EmployeeDto> create(@Valid @RequestBody UpsertEmployeeRequest req) {
    EmployeeEntity e = new EmployeeEntity();
    e.setMaNv(codes.nextNhanVienCode());
    apply(e, req);
    EmployeeEntity saved = repo.save(e);
    return ResponseEntity.status(HttpStatus.CREATED).body(EmployeeDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public EmployeeDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertEmployeeRequest req) {
    EmployeeEntity e = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy nhân viên"));
    apply(e, req);
    EmployeeEntity saved = repo.save(e);
    return EmployeeDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy nhân viên");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(EmployeeEntity e, UpsertEmployeeRequest req) {
    e.setTenNv(req.tenNv);
    e.setHinhAnh(req.hinhAnh);
    e.setNgaySinh(req.ngaySinh);
    e.setNoiSinh(req.noiSinh);
    e.setGioiTinh(req.gioiTinh);
    e.setDanTocId(req.danTocId);
    e.setEmail(req.email);
    e.setSdt(req.sdt);
    e.setCccd(req.cccd);
    e.setNgayCap(req.ngayCap);
    e.setNoiCap(req.noiCap);
    e.setDiaChi(req.diaChi);
    e.setTrinhDoId(req.trinhDoId);
    e.setPhongBanId(req.phongBanId);
    e.setChucVuId(req.chucVuId);
    e.setBangCapId(req.bangCapId);
    e.setChuyenMonId(req.chuyenMonId);
    e.setQuocTichId(req.quocTichId);
    e.setTonGiaoId(req.tonGiaoId);
  }

  public static class UpsertEmployeeRequest {
    @NotBlank
    @Size(max = 100)
    public String tenNv;

    @Size(max = 255)
    public String hinhAnh;

    @NotNull
    public LocalDateTime ngaySinh;

    @NotBlank
    @Size(max = 255)
    public String noiSinh;

    @NotBlank
    @Size(max = 10)
    public String gioiTinh;

    @NotNull
    public Integer danTocId;

    @NotBlank
    @Email
    @Size(max = 255)
    public String email;

    @NotBlank
    @Size(max = 20)
    public String sdt;

    @NotBlank
    @Size(max = 20)
    public String cccd;

    @NotNull
    public LocalDateTime ngayCap;

    @NotBlank
    @Size(max = 255)
    public String noiCap;

    @NotBlank
    @Size(max = 255)
    public String diaChi;

    @NotNull
    public Integer trinhDoId;

    @NotNull
    public Integer phongBanId;

    @NotNull
    public Integer chucVuId;

    @NotNull
    public Integer bangCapId;

    @NotNull
    public Integer chuyenMonId;

    @NotNull
    public Integer quocTichId;

    @NotNull
    public Integer tonGiaoId;
  }

  public static class EmployeeDto {
    public Integer id;
    public String maNv;
    public String tenNv;
    public String hinhAnh;
    public LocalDateTime ngaySinh;
    public String noiSinh;
    public String gioiTinh;
    public Integer danTocId;
    public String email;
    public String sdt;
    public String cccd;
    public LocalDateTime ngayCap;
    public String noiCap;
    public String diaChi;
    public Integer trinhDoId;
    public Integer phongBanId;
    public Integer chucVuId;
    public Integer bangCapId;
    public Integer chuyenMonId;
    public Integer quocTichId;
    public Integer tonGiaoId;

    public static EmployeeDto fromEntity(EmployeeEntity e) {
      EmployeeDto d = new EmployeeDto();
      d.id = e.getId();
      d.maNv = e.getMaNv();
      d.tenNv = e.getTenNv();
      d.hinhAnh = e.getHinhAnh();
      d.ngaySinh = e.getNgaySinh();
      d.noiSinh = e.getNoiSinh();
      d.gioiTinh = e.getGioiTinh();
      d.danTocId = e.getDanTocId();
      d.email = e.getEmail();
      d.sdt = e.getSdt();
      d.cccd = e.getCccd();
      d.ngayCap = e.getNgayCap();
      d.noiCap = e.getNoiCap();
      d.diaChi = e.getDiaChi();
      d.trinhDoId = e.getTrinhDoId();
      d.phongBanId = e.getPhongBanId();
      d.chucVuId = e.getChucVuId();
      d.bangCapId = e.getBangCapId();
      d.chuyenMonId = e.getChuyenMonId();
      d.quocTichId = e.getQuocTichId();
      d.tonGiaoId = e.getTonGiaoId();
      return d;
    }
  }

  public static class NextCodeDto {
    public String code;

    public NextCodeDto(String code) {
      this.code = code;
    }
  }
}

