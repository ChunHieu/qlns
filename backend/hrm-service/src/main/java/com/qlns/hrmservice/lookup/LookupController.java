package com.qlns.hrmservice.lookup;

import com.qlns.hrmservice.security.HrmAccess;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/lookups")
public class LookupController {
  private final JdbcTemplate jdbc;

  public LookupController(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  @GetMapping("/{type}")
  public List<Map<String, Object>> get(
      @PathVariable("type") String type,
      @RequestHeader(value = "X-Role", required = false) String role,
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    String normalizedType = type == null ? "" : type.trim().toLowerCase();
    if (HrmAccess.isSelfOnly(role) && normalizedType.equals("nhanvien")) {
      Integer ownEmployeeId = HrmAccess.employeeIdOrThrow(nhanVienIdHeader);
      return jdbc.query(
          "select ID as id, TenNV as name from nhanvien where ID = ?",
          ps -> ps.setInt(1, ownEmployeeId),
          (rs, i) -> Map.of("id", rs.getInt("id"), "name", rs.getString("name"))
      );
    }
    if (HrmAccess.isSelfOnly(role) && normalizedType.equals("thoigianlamviec")) {
      Integer ownEmployeeId = HrmAccess.employeeIdOrThrow(nhanVienIdHeader);
      return jdbc.query(
          "select ID as id, " +
              "concat(" +
              "  'NV ', NhanVienID, " +
              "  ' - ', SoNgayCongTinhLuong, ' cong thuong', " +
              "  ' + ', TongNgayTangCaDaDuyet, ' tang ca', " +
              "  ' (Thang ', coalesce(ThangNam, 'chua ro'), ')'" +
              ") as name " +
              "from thoigianlamviec where NhanVienID = ? order by ID desc",
          ps -> ps.setInt(1, ownEmployeeId),
          (rs, i) -> Map.of("id", rs.getInt("id"), "name", rs.getString("name"))
      );
    }
    Sql s = resolve(type);
    return jdbc.query(
        s.sql,
        (rs, i) -> Map.of(
            "id", rs.getInt("id"),
            "name", rs.getString("name")
        )
    );
  }

  private Sql resolve(String type) {
    if (type == null) throw new IllegalArgumentException("type is required");
    String t = type.trim().toLowerCase();
    if (t.equals("dantoc")) return new Sql("select ID as id, TenDanToc as name from dantoc order by TenDanToc");
    if (t.equals("phongban")) return new Sql("select ID as id, TenPhongBan as name from phongban order by TenPhongBan");
    if (t.equals("chucvu")) return new Sql("select ID as id, TenChucVu as name from chucvu order by TenChucVu");
    if (t.equals("bangcap")) return new Sql("select ID as id, TenBangCap as name from bangcap order by TenBangCap");
    if (t.equals("chuyenmon")) return new Sql("select ID as id, TenChuyenMon as name from chuyenmon order by TenChuyenMon");
    if (t.equals("trinhdo")) return new Sql("select ID as id, TenTrinhDo as name from trinhdo order by TenTrinhDo");
    if (t.equals("quoctich")) return new Sql("select ID as id, TenQuocTich as name from quoctich order by TenQuocTich");
    if (t.equals("tongiao")) return new Sql("select ID as id, TenTonGiao as name from tongiao order by TenTonGiao");
    if (t.equals("nhanvien")) return new Sql("select ID as id, TenNV as name from nhanvien order by TenNV");
    if (t.equals("phucap")) return new Sql("select ID as id, TenPhuCap as name from phucap order by TenPhuCap");
    if (t.equals("khoantru")) return new Sql("select ID as id, TenKhoanTru as name from khoantru order by TenKhoanTru");
    if (t.equals("khenthuong")) return new Sql("select ID as id, LyDoKhenThuong as name from khenthuong order by LyDoKhenThuong");
    if (t.equals("luongcoban")) return new Sql("select ID as id, TenLuongCoBan as name from luongcoban order by TenLuongCoBan");
    if (t.equals("thoigianlamviec")) {
      return new Sql(
          "select ID as id, " +
              "concat(" +
              "  'NV ', NhanVienID, " +
              "  ' - ', SoNgayCongTinhLuong, ' cong thuong', " +
              "  ' + ', TongNgayTangCaDaDuyet, ' tang ca', " +
              "  ' (Thang ', coalesce(ThangNam, 'chua ro'), ')'" +
              ") as name " +
              "from thoigianlamviec order by ID desc");
    }
    throw new IllegalArgumentException("Unsupported lookup type");
  }

  private static class Sql {
    final String sql;

    Sql(String sql) {
      this.sql = sql;
    }
  }
}
