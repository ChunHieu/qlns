package com.qlns.hrmservice.workhistory;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "quatrinhcongtac")
public class WorkHistoryEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "HopDongID")
  private Integer hopDongId;

  @Column(name = "TuNgay", nullable = false)
  private LocalDateTime tuNgay;

  @Column(name = "DenNgay")
  private LocalDateTime denNgay;

  @Column(name = "ChucVuID", nullable = false)
  private Integer chucVuId;

  @Column(name = "PhongBanID", nullable = false)
  private Integer phongBanId;

  @Column(name = "DiaDiem", nullable = false)
  private String diaDiem;

  @Column(name = "MoTa", columnDefinition = "longtext")
  private String moTa;

  public Integer getId() { return id; }
  public void setId(Integer id) { this.id = id; }

  public Integer getNhanVienId() { return nhanVienId; }
  public void setNhanVienId(Integer nhanVienId) { this.nhanVienId = nhanVienId; }

  public Integer getHopDongId() { return hopDongId; }
  public void setHopDongId(Integer hopDongId) { this.hopDongId = hopDongId; }

  public LocalDateTime getTuNgay() { return tuNgay; }
  public void setTuNgay(LocalDateTime tuNgay) { this.tuNgay = tuNgay; }

  public LocalDateTime getDenNgay() { return denNgay; }
  public void setDenNgay(LocalDateTime denNgay) { this.denNgay = denNgay; }

  public Integer getChucVuId() { return chucVuId; }
  public void setChucVuId(Integer chucVuId) { this.chucVuId = chucVuId; }

  public Integer getPhongBanId() { return phongBanId; }
  public void setPhongBanId(Integer phongBanId) { this.phongBanId = phongBanId; }

  public String getDiaDiem() { return diaDiem; }
  public void setDiaDiem(String diaDiem) { this.diaDiem = diaDiem; }

  public String getMoTa() { return moTa; }
  public void setMoTa(String moTa) { this.moTa = moTa; }
}
