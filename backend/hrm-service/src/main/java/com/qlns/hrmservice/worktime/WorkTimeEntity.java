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

  @Column(name = "SoNgayCong", nullable = false)
  private Integer soNgayCong;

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

  public Integer getSoNgayCong() {
    return soNgayCong;
  }

  public void setSoNgayCong(Integer soNgayCong) {
    this.soNgayCong = soNgayCong;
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

