package com.qlns.hrmservice.position;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Lob;
import javax.persistence.Table;

@Entity
@Table(name = "chucvu")
public class PositionEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaChucVu", nullable = false)
  private String maChucVu;

  @Column(name = "TenChucVu", nullable = false, length = 100)
  private String tenChucVu;

  @Column(name = "LuongCoBan", nullable = false)
  private Integer luongCoBan;

  @Lob
  @Column(name = "MoTa")
  private String moTa;

  public Integer getId() {
    return id;
  }

  public String getMaChucVu() {
    return maChucVu;
  }

  public void setMaChucVu(String maChucVu) {
    this.maChucVu = maChucVu;
  }

  public String getTenChucVu() {
    return tenChucVu;
  }

  public void setTenChucVu(String tenChucVu) {
    this.tenChucVu = tenChucVu;
  }

  public Integer getLuongCoBan() {
    return luongCoBan;
  }

  public void setLuongCoBan(Integer luongCoBan) {
    this.luongCoBan = luongCoBan;
  }

  public String getMoTa() {
    return moTa;
  }

  public void setMoTa(String moTa) {
    this.moTa = moTa;
  }
}

