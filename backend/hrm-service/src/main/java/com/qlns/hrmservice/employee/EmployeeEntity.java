package com.qlns.hrmservice.employee;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "nhanvien")
public class EmployeeEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaNV", nullable = false, length = 100)
  private String maNv;

  @Column(name = "TenNV", nullable = false, length = 100)
  private String tenNv;

  @Column(name = "HinhAnh", length = 255)
  private String hinhAnh;

  @Column(name = "NgaySinh", nullable = false)
  private LocalDateTime ngaySinh;

  @Column(name = "NoiSinh", nullable = false, length = 255)
  private String noiSinh;

  @Column(name = "GioiTinh", nullable = false, length = 10)
  private String gioiTinh;

  @Column(name = "DanTocID", nullable = false)
  private Integer danTocId;

  @Column(name = "Email", nullable = false, length = 255)
  private String email;

  @Column(name = "SDT", nullable = false, length = 20)
  private String sdt;

  @Column(name = "CCCD", nullable = false, length = 20)
  private String cccd;

  @Column(name = "NgayCap", nullable = false)
  private LocalDateTime ngayCap;

  @Column(name = "NoiCap", nullable = false, length = 255)
  private String noiCap;

  @Column(name = "DiaChi", nullable = false, length = 255)
  private String diaChi;

  @Column(name = "TrinhDoID", nullable = false)
  private Integer trinhDoId;

  @Column(name = "PhongBanID", nullable = false)
  private Integer phongBanId;

  @Column(name = "ChucVuID", nullable = false)
  private Integer chucVuId;

  @Column(name = "BangCapID", nullable = false)
  private Integer bangCapId;

  @Column(name = "ChuyenMonID", nullable = false)
  private Integer chuyenMonId;

  @Column(name = "QuocTichID", nullable = false)
  private Integer quocTichId;

  @Column(name = "TonGiaoID", nullable = false)
  private Integer tonGiaoId;

  @Column(name = "TrangThai", nullable = false, length = 50)
  private String trangThai;

  @Column(name = "CreatedByUserId")
  private Integer createdByUserId;

  @Column(name = "CreatedAt", nullable = false)
  private LocalDateTime createdAt;

  @Column(name = "UpdatedByUserId")
  private Integer updatedByUserId;

  @Column(name = "UpdatedAt")
  private LocalDateTime updatedAt;

  public Integer getId() {
    return id;
  }

  public String getMaNv() {
    return maNv;
  }

  public void setMaNv(String maNv) {
    this.maNv = maNv;
  }

  public String getTenNv() {
    return tenNv;
  }

  public void setTenNv(String tenNv) {
    this.tenNv = tenNv;
  }

  public String getHinhAnh() {
    return hinhAnh;
  }

  public void setHinhAnh(String hinhAnh) {
    this.hinhAnh = hinhAnh;
  }

  public LocalDateTime getNgaySinh() {
    return ngaySinh;
  }

  public void setNgaySinh(LocalDateTime ngaySinh) {
    this.ngaySinh = ngaySinh;
  }

  public String getNoiSinh() {
    return noiSinh;
  }

  public void setNoiSinh(String noiSinh) {
    this.noiSinh = noiSinh;
  }

  public String getGioiTinh() {
    return gioiTinh;
  }

  public void setGioiTinh(String gioiTinh) {
    this.gioiTinh = gioiTinh;
  }

  public Integer getDanTocId() {
    return danTocId;
  }

  public void setDanTocId(Integer danTocId) {
    this.danTocId = danTocId;
  }

  public String getEmail() {
    return email;
  }

  public void setEmail(String email) {
    this.email = email;
  }

  public String getSdt() {
    return sdt;
  }

  public void setSdt(String sdt) {
    this.sdt = sdt;
  }

  public String getCccd() {
    return cccd;
  }

  public void setCccd(String cccd) {
    this.cccd = cccd;
  }

  public LocalDateTime getNgayCap() {
    return ngayCap;
  }

  public void setNgayCap(LocalDateTime ngayCap) {
    this.ngayCap = ngayCap;
  }

  public String getNoiCap() {
    return noiCap;
  }

  public void setNoiCap(String noiCap) {
    this.noiCap = noiCap;
  }

  public String getDiaChi() {
    return diaChi;
  }

  public void setDiaChi(String diaChi) {
    this.diaChi = diaChi;
  }

  public Integer getTrinhDoId() {
    return trinhDoId;
  }

  public void setTrinhDoId(Integer trinhDoId) {
    this.trinhDoId = trinhDoId;
  }

  public Integer getPhongBanId() {
    return phongBanId;
  }

  public void setPhongBanId(Integer phongBanId) {
    this.phongBanId = phongBanId;
  }

  public Integer getChucVuId() {
    return chucVuId;
  }

  public void setChucVuId(Integer chucVuId) {
    this.chucVuId = chucVuId;
  }

  public Integer getBangCapId() {
    return bangCapId;
  }

  public void setBangCapId(Integer bangCapId) {
    this.bangCapId = bangCapId;
  }

  public Integer getChuyenMonId() {
    return chuyenMonId;
  }

  public void setChuyenMonId(Integer chuyenMonId) {
    this.chuyenMonId = chuyenMonId;
  }

  public Integer getQuocTichId() {
    return quocTichId;
  }

  public void setQuocTichId(Integer quocTichId) {
    this.quocTichId = quocTichId;
  }

  public Integer getTonGiaoId() {
    return tonGiaoId;
  }

  public void setTonGiaoId(Integer tonGiaoId) {
    this.tonGiaoId = tonGiaoId;
  }

  public String getTrangThai() {
    return trangThai;
  }

  public void setTrangThai(String trangThai) {
    this.trangThai = trangThai;
  }

  public Integer getCreatedByUserId() {
    return createdByUserId;
  }

  public void setCreatedByUserId(Integer createdByUserId) {
    this.createdByUserId = createdByUserId;
  }

  public LocalDateTime getCreatedAt() {
    return createdAt;
  }

  public void setCreatedAt(LocalDateTime createdAt) {
    this.createdAt = createdAt;
  }

  public Integer getUpdatedByUserId() {
    return updatedByUserId;
  }

  public void setUpdatedByUserId(Integer updatedByUserId) {
    this.updatedByUserId = updatedByUserId;
  }

  public LocalDateTime getUpdatedAt() {
    return updatedAt;
  }

  public void setUpdatedAt(LocalDateTime updatedAt) {
    this.updatedAt = updatedAt;
  }
}

