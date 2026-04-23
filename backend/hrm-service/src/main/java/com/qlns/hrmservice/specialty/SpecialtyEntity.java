package com.qlns.hrmservice.specialty;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "chuyenmon")
public class SpecialtyEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaChuyenMon", nullable = false)
  private String maChuyenMon;

  @Column(name = "TenChuyenMon", nullable = false, length = 100)
  private String tenChuyenMon;

  public Integer getId() {
    return id;
  }

  public String getMaChuyenMon() {
    return maChuyenMon;
  }

  public void setMaChuyenMon(String maChuyenMon) {
    this.maChuyenMon = maChuyenMon;
  }

  public String getTenChuyenMon() {
    return tenChuyenMon;
  }

  public void setTenChuyenMon(String tenChuyenMon) {
    this.tenChuyenMon = tenChuyenMon;
  }
}

