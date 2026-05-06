package com.qlns.hrmservice.businesstrip;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "congtac")
public class BusinessTripEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaCongTac", nullable = false, columnDefinition = "longtext")
  private String maCongTac;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "NgayBatDau", nullable = false)
  private LocalDateTime ngayBatDau;

  @Column(name = "NgayKetThuc", nullable = false)
  private LocalDateTime ngayKetThuc;

  @Column(name = "DiaDiem", nullable = false, columnDefinition = "longtext")
  private String diaDiem;

  @Column(name = "MucDich", nullable = false, columnDefinition = "longtext")
  private String mucDich;

  @Column(name = "TrangThai", nullable = false)
  private Boolean trangThai;

  public Integer getId() {
    return id;
  }

  public String getMaCongTac() {
    return maCongTac;
  }

  public void setMaCongTac(String maCongTac) {
    this.maCongTac = maCongTac;
  }

  public Integer getNhanVienId() {
    return nhanVienId;
  }

  public void setNhanVienId(Integer nhanVienId) {
    this.nhanVienId = nhanVienId;
  }

  public LocalDateTime getNgayBatDau() {
    return ngayBatDau;
  }

  public void setNgayBatDau(LocalDateTime ngayBatDau) {
    this.ngayBatDau = ngayBatDau;
  }

  public LocalDateTime getNgayKetThuc() {
    return ngayKetThuc;
  }

  public void setNgayKetThuc(LocalDateTime ngayKetThuc) {
    this.ngayKetThuc = ngayKetThuc;
  }

  public String getDiaDiem() {
    return diaDiem;
  }

  public void setDiaDiem(String diaDiem) {
    this.diaDiem = diaDiem;
  }

  public String getMucDich() {
    return mucDich;
  }

  public void setMucDich(String mucDich) {
    this.mucDich = mucDich;
  }

  public Boolean getTrangThai() {
    return trangThai;
  }

  public void setTrangThai(Boolean trangThai) {
    this.trangThai = trangThai;
  }
}

