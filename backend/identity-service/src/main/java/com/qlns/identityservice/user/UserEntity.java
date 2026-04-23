package com.qlns.identityservice.user;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "nguoidung")
public class UserEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "EmailID")
  private String emailId;

  @Column(name = "SDTID")
  private String sdtId;

  @Column(name = "DiaChiID")
  private String diaChiId;

  @Column(name = "TenDangNhap", nullable = false, length = 50)
  private String tenDangNhap;

  @Column(name = "MatKhau", nullable = false, length = 255)
  private String matKhau;

  @Column(name = "Quyen", nullable = false)
  private Integer quyen;

  public Integer getId() {
    return id;
  }

  public Integer getNhanVienId() {
    return nhanVienId;
  }

  public void setNhanVienId(Integer nhanVienId) {
    this.nhanVienId = nhanVienId;
  }

  public String getEmailId() {
    return emailId;
  }

  public void setEmailId(String emailId) {
    this.emailId = emailId;
  }

  public String getSdtId() {
    return sdtId;
  }

  public void setSdtId(String sdtId) {
    this.sdtId = sdtId;
  }

  public String getDiaChiId() {
    return diaChiId;
  }

  public void setDiaChiId(String diaChiId) {
    this.diaChiId = diaChiId;
  }

  public String getTenDangNhap() {
    return tenDangNhap;
  }

  public void setTenDangNhap(String tenDangNhap) {
    this.tenDangNhap = tenDangNhap;
  }

  public String getMatKhau() {
    return matKhau;
  }

  public void setMatKhau(String matKhau) {
    this.matKhau = matKhau;
  }

  public Integer getQuyen() {
    return quyen;
  }

  public void setQuyen(Integer quyen) {
    this.quyen = quyen;
  }
}

