package com.qlns.hrmservice.department;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "phongban")
public class DepartmentEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaPhongBan", nullable = false)
  private String maPhongBan;

  @Column(name = "TenPhongBan", nullable = false, length = 100)
  private String tenPhongBan;

  public Integer getId() {
    return id;
  }

  public String getMaPhongBan() {
    return maPhongBan;
  }

  public void setMaPhongBan(String maPhongBan) {
    this.maPhongBan = maPhongBan;
  }

  public String getTenPhongBan() {
    return tenPhongBan;
  }

  public void setTenPhongBan(String tenPhongBan) {
    this.tenPhongBan = tenPhongBan;
  }
}

