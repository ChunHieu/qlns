package com.qlns.hrmservice.contract;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "hopdong")
public class ContractEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaHopDong", nullable = false, columnDefinition = "longtext")
  private String maHopDong;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "NgayVaoLam", nullable = false)
  private LocalDateTime ngayVaoLam;

  @Column(name = "NgayKetThuc", nullable = false)
  private LocalDateTime ngayKetThuc;

  @Column(name = "MoTa", columnDefinition = "longtext")
  private String moTa;

  @Column(name = "NgayKy", nullable = false)
  private LocalDateTime ngayKy;

  @Column(name = "PhongBanID", nullable = false)
  private Integer phongBanId;

  @Column(name = "ChucVuID", nullable = false)
  private Integer chucVuId;

  @Column(name = "DiaDiemLamViec", length = 255)
  private String diaDiemLamViec;

  @Column(name = "TrangThai", nullable = false, length = 50)
  private String trangThai;

  @Column(name = "NgayGui")
  private LocalDateTime ngayGui;

  @Column(name = "SignedFileUrl", length = 1000)
  private String signedFileUrl;

  @Column(name = "NguoiKyAdmin", length = 255)
  private String nguoiKyAdmin;

  @Column(name = "NgayKyAdmin")
  private LocalDateTime ngayKyAdmin;

  @Column(name = "ChuKyAdminUrl", columnDefinition = "longtext")
  private String chuKyAdminUrl;

  @Column(name = "NguoiKyNhanVien", length = 255)
  private String nguoiKyNhanVien;

  @Column(name = "NgayKyNhanVien")
  private LocalDateTime ngayKyNhanVien;

  @Column(name = "ChuKyNhanVienUrl", columnDefinition = "longtext")
  private String chuKyNhanVienUrl;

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

  public String getMaHopDong() {
    return maHopDong;
  }

  public void setMaHopDong(String maHopDong) {
    this.maHopDong = maHopDong;
  }

  public Integer getNhanVienId() {
    return nhanVienId;
  }

  public void setNhanVienId(Integer nhanVienId) {
    this.nhanVienId = nhanVienId;
  }

  public LocalDateTime getNgayVaoLam() {
    return ngayVaoLam;
  }

  public void setNgayVaoLam(LocalDateTime ngayVaoLam) {
    this.ngayVaoLam = ngayVaoLam;
  }

  public LocalDateTime getNgayKetThuc() {
    return ngayKetThuc;
  }

  public void setNgayKetThuc(LocalDateTime ngayKetThuc) {
    this.ngayKetThuc = ngayKetThuc;
  }

  public String getMoTa() {
    return moTa;
  }

  public void setMoTa(String moTa) {
    this.moTa = moTa;
  }

  public LocalDateTime getNgayKy() {
    return ngayKy;
  }

  public void setNgayKy(LocalDateTime ngayKy) {
    this.ngayKy = ngayKy;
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

  public String getDiaDiemLamViec() {
    return diaDiemLamViec;
  }

  public void setDiaDiemLamViec(String diaDiemLamViec) {
    this.diaDiemLamViec = diaDiemLamViec;
  }

  public String getTrangThai() {
    return trangThai;
  }

  public void setTrangThai(String trangThai) {
    this.trangThai = trangThai;
  }

  public LocalDateTime getNgayGui() {
    return ngayGui;
  }

  public void setNgayGui(LocalDateTime ngayGui) {
    this.ngayGui = ngayGui;
  }

  public String getSignedFileUrl() {
    return signedFileUrl;
  }

  public void setSignedFileUrl(String signedFileUrl) {
    this.signedFileUrl = signedFileUrl;
  }

  public String getNguoiKyAdmin() {
    return nguoiKyAdmin;
  }

  public void setNguoiKyAdmin(String nguoiKyAdmin) {
    this.nguoiKyAdmin = nguoiKyAdmin;
  }

  public LocalDateTime getNgayKyAdmin() {
    return ngayKyAdmin;
  }

  public void setNgayKyAdmin(LocalDateTime ngayKyAdmin) {
    this.ngayKyAdmin = ngayKyAdmin;
  }

  public String getChuKyAdminUrl() {
    return chuKyAdminUrl;
  }

  public void setChuKyAdminUrl(String chuKyAdminUrl) {
    this.chuKyAdminUrl = chuKyAdminUrl;
  }

  public String getNguoiKyNhanVien() {
    return nguoiKyNhanVien;
  }

  public void setNguoiKyNhanVien(String nguoiKyNhanVien) {
    this.nguoiKyNhanVien = nguoiKyNhanVien;
  }

  public LocalDateTime getNgayKyNhanVien() {
    return ngayKyNhanVien;
  }

  public void setNgayKyNhanVien(LocalDateTime ngayKyNhanVien) {
    this.ngayKyNhanVien = ngayKyNhanVien;
  }

  public String getChuKyNhanVienUrl() {
    return chuKyNhanVienUrl;
  }

  public void setChuKyNhanVienUrl(String chuKyNhanVienUrl) {
    this.chuKyNhanVienUrl = chuKyNhanVienUrl;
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

