package com.qlns.hrmservice.deduction;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "khoantru")
public class DeductionEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaKhoanTru", nullable = false, columnDefinition = "longtext")
  private String maKhoanTru;

  @Column(name = "TenKhoanTru", nullable = false, length = 100)
  private String tenKhoanTru;

  @Column(name = "SoTien", nullable = false)
  private Integer soTien;

  public Integer getId() {
    return id;
  }

  public String getMaKhoanTru() {
    return maKhoanTru;
  }

  public void setMaKhoanTru(String maKhoanTru) {
    this.maKhoanTru = maKhoanTru;
  }

  public String getTenKhoanTru() {
    return tenKhoanTru;
  }

  public void setTenKhoanTru(String tenKhoanTru) {
    this.tenKhoanTru = tenKhoanTru;
  }

  public Integer getSoTien() {
    return soTien;
  }

  public void setSoTien(Integer soTien) {
    this.soTien = soTien;
  }
}
