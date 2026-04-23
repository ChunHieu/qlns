package com.qlns.hrmservice.payroll;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "luong")
public class PayrollEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "ChucVuID", nullable = false)
  private Integer chucVuId;

  @Column(name = "ThoiGianLamViecID", nullable = false)
  private Integer thoiGianLamViecId;

  @Column(name = "LuongCoBanID", nullable = false)
  private Integer luongCoBanId;

  @Column(name = "PhuCapID", nullable = false)
  private Integer phuCapId;

  @Column(name = "KhenThuongID", nullable = false)
  private Integer khenThuongId;

  @Column(name = "KhoanTruID", nullable = false)
  private Integer khoanTruId;

  @Column(name = "TongThuNhap", nullable = false)
  private Float tongThuNhap;

  @Column(name = "NgayThanhToan", nullable = false)
  private LocalDateTime ngayThanhToan;

  @Column(name = "PhuongThucThanhToan", nullable = false, length = 100)
  private String phuongThucThanhToan;

  @Column(name = "TenKhoanTruID", nullable = false)
  private String tenKhoanTruId;

  @Column(name = "LyDoKhenThuongID", nullable = false)
  private String lyDoKhenThuongId;

  @Column(name = "TenPhuCapID", nullable = false)
  private String tenPhuCapId;

  public Integer getId() {
    return id;
  }

  public Integer getNhanVienId() {
    return nhanVienId;
  }

  public void setNhanVienId(Integer nhanVienId) {
    this.nhanVienId = nhanVienId;
  }

  public Integer getChucVuId() {
    return chucVuId;
  }

  public void setChucVuId(Integer chucVuId) {
    this.chucVuId = chucVuId;
  }

  public Integer getThoiGianLamViecId() {
    return thoiGianLamViecId;
  }

  public void setThoiGianLamViecId(Integer thoiGianLamViecId) {
    this.thoiGianLamViecId = thoiGianLamViecId;
  }

  public Integer getLuongCoBanId() {
    return luongCoBanId;
  }

  public void setLuongCoBanId(Integer luongCoBanId) {
    this.luongCoBanId = luongCoBanId;
  }

  public Integer getPhuCapId() {
    return phuCapId;
  }

  public void setPhuCapId(Integer phuCapId) {
    this.phuCapId = phuCapId;
  }

  public Integer getKhenThuongId() {
    return khenThuongId;
  }

  public void setKhenThuongId(Integer khenThuongId) {
    this.khenThuongId = khenThuongId;
  }

  public Integer getKhoanTruId() {
    return khoanTruId;
  }

  public void setKhoanTruId(Integer khoanTruId) {
    this.khoanTruId = khoanTruId;
  }

  public Float getTongThuNhap() {
    return tongThuNhap;
  }

  public void setTongThuNhap(Float tongThuNhap) {
    this.tongThuNhap = tongThuNhap;
  }

  public LocalDateTime getNgayThanhToan() {
    return ngayThanhToan;
  }

  public void setNgayThanhToan(LocalDateTime ngayThanhToan) {
    this.ngayThanhToan = ngayThanhToan;
  }

  public String getPhuongThucThanhToan() {
    return phuongThucThanhToan;
  }

  public void setPhuongThucThanhToan(String phuongThucThanhToan) {
    this.phuongThucThanhToan = phuongThucThanhToan;
  }

  public String getTenKhoanTruId() {
    return tenKhoanTruId;
  }

  public void setTenKhoanTruId(String tenKhoanTruId) {
    this.tenKhoanTruId = tenKhoanTruId;
  }

  public String getLyDoKhenThuongId() {
    return lyDoKhenThuongId;
  }

  public void setLyDoKhenThuongId(String lyDoKhenThuongId) {
    this.lyDoKhenThuongId = lyDoKhenThuongId;
  }

  public String getTenPhuCapId() {
    return tenPhuCapId;
  }

  public void setTenPhuCapId(String tenPhuCapId) {
    this.tenPhuCapId = tenPhuCapId;
  }
}

