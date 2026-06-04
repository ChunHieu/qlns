package com.qlns.hrmservice.worktime;

import java.time.LocalDate;
import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "worktime_adjustment")
public class WorkTimeAdjustmentEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "ThoiGianLamViecID", nullable = false)
  private Integer thoiGianLamViecId;

  @Column(name = "LeaveRequestID", nullable = false)
  private Integer leaveRequestId;

  @Column(name = "Thang", nullable = false)
  private LocalDate thang;

  @Column(name = "SoNgayDieuChinh", nullable = false)
  private Double soNgayDieuChinh;

  @Column(name = "LoaiNguon", nullable = false, length = 50)
  private String loaiNguon;

  @Column(name = "CreatedAt", nullable = false)
  private LocalDateTime createdAt;

  public Integer getId() {
    return id;
  }

  public Integer getNhanVienId() {
    return nhanVienId;
  }

  public void setNhanVienId(Integer nhanVienId) {
    this.nhanVienId = nhanVienId;
  }

  public Integer getThoiGianLamViecId() {
    return thoiGianLamViecId;
  }

  public void setThoiGianLamViecId(Integer thoiGianLamViecId) {
    this.thoiGianLamViecId = thoiGianLamViecId;
  }

  public Integer getLeaveRequestId() {
    return leaveRequestId;
  }

  public void setLeaveRequestId(Integer leaveRequestId) {
    this.leaveRequestId = leaveRequestId;
  }

  public LocalDate getThang() {
    return thang;
  }

  public void setThang(LocalDate thang) {
    this.thang = thang;
  }

  public Double getSoNgayDieuChinh() {
    return soNgayDieuChinh;
  }

  public void setSoNgayDieuChinh(Double soNgayDieuChinh) {
    this.soNgayDieuChinh = soNgayDieuChinh;
  }

  public String getLoaiNguon() {
    return loaiNguon;
  }

  public void setLoaiNguon(String loaiNguon) {
    this.loaiNguon = loaiNguon;
  }

  public LocalDateTime getCreatedAt() {
    return createdAt;
  }

  public void setCreatedAt(LocalDateTime createdAt) {
    this.createdAt = createdAt;
  }
}
