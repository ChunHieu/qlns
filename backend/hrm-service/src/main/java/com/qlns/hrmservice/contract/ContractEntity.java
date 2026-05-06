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
}

