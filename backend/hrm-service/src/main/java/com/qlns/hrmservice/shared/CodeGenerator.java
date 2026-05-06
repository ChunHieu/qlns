package com.qlns.hrmservice.shared;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class CodeGenerator {
  private final JdbcTemplate jdbc;

  public CodeGenerator(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  @Transactional(readOnly = true)
  public String nextBangCapCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaBangCap, 4) as unsigned)) " +
            "from bangcap where MaBangCap like 'MBC%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MBC%04d", next);
  }

  @Transactional(readOnly = true)
  public String nextChucVuCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaChucVu, 4) as unsigned)) " +
            "from chucvu where MaChucVu like 'MCV%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MCV%04d", next);
  }

  @Transactional(readOnly = true)
  public String nextPhongBanCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaPhongBan, 4) as unsigned)) " +
            "from phongban where MaPhongBan like 'MPB%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MPB%04d", next);
  }

  @Transactional(readOnly = true)
  public String nextNhanVienCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaNV, 4) as unsigned)) " +
            "from nhanvien where MaNV like 'MNV%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MNV%04d", next);
  }

  @Transactional(readOnly = true)
  public String nextChuyenMonCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaChuyenMon, 4) as unsigned)) " +
            "from chuyenmon where MaChuyenMon like 'MCM%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MCM%04d", next);
  }

  @Transactional(readOnly = true)
  public String nextTrinhDoCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaTrinhDo, 4) as unsigned)) " +
            "from trinhdo where MaTrinhDo like 'MTD%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MTD%04d", next);
  }

  @Transactional(readOnly = true)
  public String nextKhenThuongCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaKhenThuong, 4) as unsigned)) " +
            "from khenthuong where MaKhenThuong like 'MKT%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MKT%04d", next);
  }

  @Transactional(readOnly = true)
  public String nextHopDongCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaHopDong, 4) as unsigned)) " +
            "from hopdong where MaHopDong like 'MHD%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MHD%04d", next);
  }

  @Transactional(readOnly = true)
  public String nextCongTacCode() {
    Integer max = jdbc.queryForObject(
        "select max(cast(substring(MaCongTac, 4) as unsigned)) " +
            "from congtac where MaCongTac like 'MCT%'",
        Integer.class
    );
    int next = (max == null ? 0 : max) + 1;
    return String.format("MCT%04d", next);
  }
}

