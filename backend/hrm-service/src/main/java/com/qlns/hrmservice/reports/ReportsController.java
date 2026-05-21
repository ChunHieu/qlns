package com.qlns.hrmservice.reports;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/reports")
public class ReportsController {
  private final JdbcTemplate jdbc;

  public ReportsController(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  @GetMapping("/summary")
  public ReportsSummaryDto summary() {
    ReportsSummaryDto dto = new ReportsSummaryDto();
    dto.nhanVien = count("select count(*) from nhanvien");
    dto.phongBan = count("select count(*) from phongban");
    dto.chucVu = count("select count(*) from chucvu");
    dto.hopDong = count("select count(*) from hopdong");
    dto.congTac = count("select count(*) from congtac");
    dto.luong = count("select count(*) from luong");
    dto.khenThuong = count("select count(*) from khenthuong");
    dto.phucap = count("select count(*) from phucap");
    dto.khoantru = count("select count(*) from khoantru");
    return dto;
  }

  @GetMapping("/overview")
  public ReportsOverviewDto overview() {
    ReportsOverviewDto dto = new ReportsOverviewDto();
    dto.summary = summary();
    dto.hopDongDangHieuLuc = count(
        "select count(*) from hopdong " +
        "where NgayVaoLam <= now() and NgayKetThuc >= now()"
    );
    dto.hopDongHetHan = count("select count(*) from hopdong where NgayKetThuc < now()");
    dto.hopDongSapHetHan30Ngay = count(
        "select count(*) from hopdong " +
        "where NgayKetThuc >= now() and NgayKetThuc < date_add(now(), interval 30 day)"
    );
    dto.quyLuongThangNay = sumDouble(
        "select coalesce(sum(TongThuNhap), 0) from luong " +
        "where year(NgayThanhToan) = year(now()) and month(NgayThanhToan) = month(now())"
    );
    dto.banGhiLuongThangNay = count(
        "select count(*) from luong " +
        "where year(NgayThanhToan) = year(now()) and month(NgayThanhToan) = month(now())"
    );
    return dto;
  }

  private long count(String sql) {
    Long n = jdbc.queryForObject(sql, Long.class);
    return n == null ? 0L : n;
  }

  private double sumDouble(String sql) {
    Double n = jdbc.queryForObject(sql, Double.class);
    return n == null ? 0d : n;
  }

  public static class ReportsSummaryDto {
    public long nhanVien;
    public long phongBan;
    public long chucVu;
    public long hopDong;
    public long congTac;
    public long luong;
    public long khenThuong;
    public long phucap;
    public long khoantru;
  }

  public static class ReportsOverviewDto {
    public ReportsSummaryDto summary;
    public long hopDongDangHieuLuc;
    public long hopDongHetHan;
    public long hopDongSapHetHan30Ngay;
    public double quyLuongThangNay;
    public long banGhiLuongThangNay;
  }
}
