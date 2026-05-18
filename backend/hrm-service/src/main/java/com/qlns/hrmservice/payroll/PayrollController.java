package com.qlns.hrmservice.payroll;

import com.qlns.hrmservice.web.NotFoundException;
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
import org.springframework.jdbc.core.JdbcTemplate;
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
@RequestMapping("/payroll")
public class PayrollController {
  private final PayrollRepository repo;
  private final JdbcTemplate jdbc;

  public PayrollController(PayrollRepository repo, JdbcTemplate jdbc) {
    this.repo = repo;
    this.jdbc = jdbc;
  }

  @GetMapping
  public Page<PayrollDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "employeeId", required = false) Integer employeeId,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return repo.search(keyword, employeeId, pageable).map(PayrollDto::fromEntity);
  }

  @GetMapping("/{id}")
  public PayrollDto detail(@PathVariable("id") Integer id) {
    PayrollEntity p = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy bảng lương"));
    return PayrollDto.fromEntity(p);
  }

  @PostMapping
  public ResponseEntity<PayrollDto> create(@Valid @RequestBody UpsertPayrollRequest req) {
    PayrollEntity p = new PayrollEntity();
    apply(p, req);
    PayrollEntity saved = repo.save(p);
    return ResponseEntity.status(HttpStatus.CREATED).body(PayrollDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public PayrollDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpsertPayrollRequest req) {
    PayrollEntity p = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy bảng lương"));
    apply(p, req);
    PayrollEntity saved = repo.save(p);
    return PayrollDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy bảng lương");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  private void apply(PayrollEntity p, UpsertPayrollRequest req) {
    p.setNhanVienId(req.nhanVienId);
    p.setChucVuId(req.chucVuId);
    p.setThoiGianLamViecId(req.thoiGianLamViecId);
    p.setLuongCoBanId(req.luongCoBanId);
    p.setPhuCapId(req.phuCapId);
    p.setKhenThuongId(req.khenThuongId);
    p.setKhoanTruId(req.khoanTruId);
    p.setNgayThanhToan(req.ngayThanhToan);
    p.setPhuongThucThanhToan(req.phuongThucThanhToan);

    // Auto fill names + auto compute total income:
    Integer baseSalary = getIntOrThrow("select LuongCoBan from chucvu where ID = ?", req.chucVuId, "Không tìm thấy lương cơ bản của chức vụ");
    Integer allowance = getIntOrThrow("select SoTienPhuCap from phucap where ID = ?", req.phuCapId, "Không tìm thấy phụ cấp");
    Integer rewardMoney = getIntOrThrow("select SoTienKhenThuong from khenthuong where ID = ?", req.khenThuongId, "Không tìm thấy khen thưởng");
    Integer deduction = getIntOrThrow("select SoTien from khoantru where ID = ?", req.khoanTruId, "Không tìm thấy khoản trừ");
    Integer soNgayCong = getIntOrThrow("select SoNgayCong from thoigianlamviec where ID = ?", req.thoiGianLamViecId, "Không tìm thấy số ngày công");

    String tenPhuCap = getStringOrThrow("select TenPhuCap from phucap where ID = ?", req.phuCapId, "Không tìm thấy phụ cấp");
    String tenKhoanTru = getStringOrThrow("select TenKhoanTru from khoantru where ID = ?", req.khoanTruId, "Không tìm thấy khoản trừ");
    String lyDoKhenThuong = getStringOrThrow("select LyDoKhenThuong from khenthuong where ID = ?", req.khenThuongId, "Không tìm thấy khen thưởng");

    p.setTenPhuCapId(tenPhuCap);
    p.setTenKhoanTruId(tenKhoanTru);
    p.setLyDoKhenThuongId(lyDoKhenThuong);

    // Tính lương thực tế dựa trên ngày công thực tế (mặc định 26 ngày công chuẩn)
    float luongThucTe = ((baseSalary == null ? 0f : baseSalary) / 26f) * (soNgayCong == null ? 0 : soNgayCong);
    float total = Math.round(luongThucTe)
        + (allowance == null ? 0 : allowance)
        + (rewardMoney == null ? 0 : rewardMoney)
        - (deduction == null ? 0 : deduction);
    p.setTongThuNhap(total);
  }

  private Integer getIntOrThrow(String sql, Integer id, String notFoundMessage) {
    Integer v = jdbc.query(sql, ps -> ps.setInt(1, id), rs -> rs.next() ? rs.getInt(1) : null);
    if (v == null) throw new NotFoundException(notFoundMessage);
    return v;
  }

  private String getStringOrThrow(String sql, Integer id, String notFoundMessage) {
    String v = jdbc.query(sql, ps -> ps.setInt(1, id), rs -> rs.next() ? rs.getString(1) : null);
    if (v == null) throw new NotFoundException(notFoundMessage);
    return v;
  }

  public static class UpsertPayrollRequest {
    @NotNull
    public Integer nhanVienId;

    @NotNull
    public Integer chucVuId;

    @NotNull
    public Integer thoiGianLamViecId;

    @NotNull
    public Integer luongCoBanId;

    @NotNull
    public Integer phuCapId;

    @NotNull
    public Integer khenThuongId;

    @NotNull
    public Integer khoanTruId;

    @NotNull
    public LocalDateTime ngayThanhToan;

    @NotBlank
    @Size(max = 100)
    public String phuongThucThanhToan;
  }

  public static class PayrollDto {
    public Integer id;
    public Integer nhanVienId;
    public Integer chucVuId;
    public Integer thoiGianLamViecId;
    public Integer luongCoBanId;
    public Integer phuCapId;
    public Integer khenThuongId;
    public Integer khoanTruId;
    public Float tongThuNhap;
    public LocalDateTime ngayThanhToan;
    public String phuongThucThanhToan;
    public String tenKhoanTruId;
    public String lyDoKhenThuongId;
    public String tenPhuCapId;

    public static PayrollDto fromEntity(PayrollEntity p) {
      PayrollDto dto = new PayrollDto();
      dto.id = p.getId();
      dto.nhanVienId = p.getNhanVienId();
      dto.chucVuId = p.getChucVuId();
      dto.thoiGianLamViecId = p.getThoiGianLamViecId();
      dto.luongCoBanId = p.getLuongCoBanId();
      dto.phuCapId = p.getPhuCapId();
      dto.khenThuongId = p.getKhenThuongId();
      dto.khoanTruId = p.getKhoanTruId();
      dto.tongThuNhap = p.getTongThuNhap();
      dto.ngayThanhToan = p.getNgayThanhToan();
      dto.phuongThucThanhToan = p.getPhuongThucThanhToan();
      dto.tenKhoanTruId = p.getTenKhoanTruId();
      dto.lyDoKhenThuongId = p.getLyDoKhenThuongId();
      dto.tenPhuCapId = p.getTenPhuCapId();
      return dto;
    }
  }
}

