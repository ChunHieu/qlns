package com.qlns.hrmservice.worktime;

import java.time.LocalDate;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "thoigianlamviec")
public class WorkTimeEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "SoNgayCongGoc", nullable = false)
  private Double soNgayCongGoc;

  @Column(name = "TongNgayNghiDaDuyet", nullable = false)
  private Double tongNgayNghiDaDuyet;

  @Column(name = "TongNgayTangCaDaDuyet", nullable = false)
  private Double tongNgayTangCaDaDuyet;

  @Column(name = "SoNgayCongTinhLuong", nullable = false)
  private Double soNgayCongTinhLuong;

  @Column(name = "ThangNam", length = 50)
  private String thangNam;

  @Column(name = "Thang")
  private LocalDate thang;

  public Integer getId() {
    return id;
  }

  public Integer getNhanVienId() {
    return nhanVienId;
  }

  public void setNhanVienId(Integer nhanVienId) {
    this.nhanVienId = nhanVienId;
  }

  public Double getSoNgayCongGoc() {
    return soNgayCongGoc;
  }

  public void setSoNgayCongGoc(Double soNgayCongGoc) {
    this.soNgayCongGoc = soNgayCongGoc;
  }

  public Double getTongNgayNghiDaDuyet() {
    return tongNgayNghiDaDuyet;
  }

  public void setTongNgayNghiDaDuyet(Double tongNgayNghiDaDuyet) {
    this.tongNgayNghiDaDuyet = tongNgayNghiDaDuyet;
  }

  public Double getSoNgayCongTinhLuong() {
    return soNgayCongTinhLuong;
  }

  public void setSoNgayCongTinhLuong(Double soNgayCongTinhLuong) {
    this.soNgayCongTinhLuong = soNgayCongTinhLuong;
  }

  public Double getTongNgayTangCaDaDuyet() {
    return tongNgayTangCaDaDuyet;
  }

  public void setTongNgayTangCaDaDuyet(Double tongNgayTangCaDaDuyet) {
    this.tongNgayTangCaDaDuyet = tongNgayTangCaDaDuyet;
  }

  public String getThangNam() {
    return thangNam;
  }

  public void setThangNam(String thangNam) {
    this.thangNam = thangNam;
  }

  public LocalDate getThang() {
    return thang;
  }

  public void setThang(LocalDate thang) {
    this.thang = thang;
  }
}
