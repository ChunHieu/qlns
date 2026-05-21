package com.qlns.hrmservice.payroll;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "luong_chitiet")
public class PayrollItemEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "LuongID", nullable = false)
  private Integer luongId;

  @Column(name = "Loai", nullable = false, length = 20)
  private String loai;

  @Column(name = "RefID", nullable = false)
  private Integer refId;

  @Column(name = "TenMuc", nullable = false, length = 255)
  private String tenMuc;

  @Column(name = "SoTien", nullable = false)
  private Integer soTien;

  public Integer getId() {
    return id;
  }

  public Integer getLuongId() {
    return luongId;
  }

  public void setLuongId(Integer luongId) {
    this.luongId = luongId;
  }

  public String getLoai() {
    return loai;
  }

  public void setLoai(String loai) {
    this.loai = loai;
  }

  public Integer getRefId() {
    return refId;
  }

  public void setRefId(Integer refId) {
    this.refId = refId;
  }

  public String getTenMuc() {
    return tenMuc;
  }

  public void setTenMuc(String tenMuc) {
    this.tenMuc = tenMuc;
  }

  public Integer getSoTien() {
    return soTien;
  }

  public void setSoTien(Integer soTien) {
    this.soTien = soTien;
  }
}
