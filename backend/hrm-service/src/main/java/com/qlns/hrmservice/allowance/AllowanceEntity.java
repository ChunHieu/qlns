package com.qlns.hrmservice.allowance;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "phucap")
public class AllowanceEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "TenPhuCap", nullable = false, length = 100)
  private String tenPhuCap;

  @Column(name = "SoTienPhuCap", nullable = false)
  private Integer soTienPhuCap;

  public Integer getId() {
    return id;
  }

  public String getTenPhuCap() {
    return tenPhuCap;
  }

  public void setTenPhuCap(String tenPhuCap) {
    this.tenPhuCap = tenPhuCap;
  }

  public Integer getSoTienPhuCap() {
    return soTienPhuCap;
  }

  public void setSoTienPhuCap(Integer soTienPhuCap) {
    this.soTienPhuCap = soTienPhuCap;
  }
}
