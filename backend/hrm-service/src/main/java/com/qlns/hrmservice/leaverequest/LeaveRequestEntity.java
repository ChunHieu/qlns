package com.qlns.hrmservice.leaverequest;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "donnghiphep")
public class LeaveRequestEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaDon", nullable = false, length = 30)
  private String maDon;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "LoaiDon", nullable = false, length = 50)
  private String loaiDon;

  @Column(name = "TuNgay", nullable = false)
  private LocalDateTime tuNgay;

  @Column(name = "DenNgay", nullable = false)
  private LocalDateTime denNgay;

  @Column(name = "SoNgay", nullable = false)
  private Double soNgay;

  @Column(name = "LyDo", nullable = false, columnDefinition = "longtext")
  private String lyDo;

  @Column(name = "TrangThai", nullable = false, length = 20)
  private String trangThai;

  @Column(name = "NguoiDuyetID")
  private Integer nguoiDuyetId;

  @Column(name = "GhiChuDuyet", columnDefinition = "longtext")
  private String ghiChuDuyet;

  @Column(name = "CreatedAt", nullable = false)
  private LocalDateTime createdAt;

  @Column(name = "UpdatedAt", nullable = false)
  private LocalDateTime updatedAt;

  public Integer getId() {
    return id;
  }

  public String getMaDon() {
    return maDon;
  }

  public void setMaDon(String maDon) {
    this.maDon = maDon;
  }

  public Integer getNhanVienId() {
    return nhanVienId;
  }

  public void setNhanVienId(Integer nhanVienId) {
    this.nhanVienId = nhanVienId;
  }

  public String getLoaiDon() {
    return loaiDon;
  }

  public void setLoaiDon(String loaiDon) {
    this.loaiDon = loaiDon;
  }

  public LocalDateTime getTuNgay() {
    return tuNgay;
  }

  public void setTuNgay(LocalDateTime tuNgay) {
    this.tuNgay = tuNgay;
  }

  public LocalDateTime getDenNgay() {
    return denNgay;
  }

  public void setDenNgay(LocalDateTime denNgay) {
    this.denNgay = denNgay;
  }

  public Double getSoNgay() {
    return soNgay;
  }

  public void setSoNgay(Double soNgay) {
    this.soNgay = soNgay;
  }

  public String getLyDo() {
    return lyDo;
  }

  public void setLyDo(String lyDo) {
    this.lyDo = lyDo;
  }

  public String getTrangThai() {
    return trangThai;
  }

  public void setTrangThai(String trangThai) {
    this.trangThai = trangThai;
  }

  public Integer getNguoiDuyetId() {
    return nguoiDuyetId;
  }

  public void setNguoiDuyetId(Integer nguoiDuyetId) {
    this.nguoiDuyetId = nguoiDuyetId;
  }

  public String getGhiChuDuyet() {
    return ghiChuDuyet;
  }

  public void setGhiChuDuyet(String ghiChuDuyet) {
    this.ghiChuDuyet = ghiChuDuyet;
  }

  public LocalDateTime getCreatedAt() {
    return createdAt;
  }

  public void setCreatedAt(LocalDateTime createdAt) {
    this.createdAt = createdAt;
  }

  public LocalDateTime getUpdatedAt() {
    return updatedAt;
  }

  public void setUpdatedAt(LocalDateTime updatedAt) {
    this.updatedAt = updatedAt;
  }
}
