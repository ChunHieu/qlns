package com.qlns.hrmservice.employee;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "nhanvien_bangcap")
public class EmployeeDegreeEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "NhanVienID", nullable = false)
  private Integer nhanVienId;

  @Column(name = "BangCapID", nullable = false)
  private Integer bangCapId;

  @Column(name = "ChuyenNganh", length = 255)
  private String chuyenNganh;

  @Column(name = "NoiDaoTao", length = 255)
  private String noiDaoTao;

  @Column(name = "NamTotNghiep")
  private Integer namTotNghiep;

  @Column(name = "XepLoai", length = 100)
  private String xepLoai;

  @Column(name = "LaBangCapChinh", nullable = false)
  private Boolean laBangCapChinh = false;

  public Integer getId() {
    return id;
  }

  public Integer getNhanVienId() {
    return nhanVienId;
  }

  public void setNhanVienId(Integer nhanVienId) {
    this.nhanVienId = nhanVienId;
  }

  public Integer getBangCapId() {
    return bangCapId;
  }

  public void setBangCapId(Integer bangCapId) {
    this.bangCapId = bangCapId;
  }

  public String getChuyenNganh() {
    return chuyenNganh;
  }

  public void setChuyenNganh(String chuyenNganh) {
    this.chuyenNganh = chuyenNganh;
  }

  public String getNoiDaoTao() {
    return noiDaoTao;
  }

  public void setNoiDaoTao(String noiDaoTao) {
    this.noiDaoTao = noiDaoTao;
  }

  public Integer getNamTotNghiep() {
    return namTotNghiep;
  }

  public void setNamTotNghiep(Integer namTotNghiep) {
    this.namTotNghiep = namTotNghiep;
  }

  public String getXepLoai() {
    return xepLoai;
  }

  public void setXepLoai(String xepLoai) {
    this.xepLoai = xepLoai;
  }

  public Boolean getLaBangCapChinh() {
    return laBangCapChinh;
  }

  public void setLaBangCapChinh(Boolean laBangCapChinh) {
    this.laBangCapChinh = laBangCapChinh;
  }
}
