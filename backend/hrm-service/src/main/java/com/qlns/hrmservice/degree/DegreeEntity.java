package com.qlns.hrmservice.degree;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "bangcap")
public class DegreeEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaBangCap", nullable = false)
  private String maBangCap;

  @Column(name = "TenBangCap", nullable = false, length = 100)
  private String tenBangCap;

  public Integer getId() {
    return id;
  }

  public String getMaBangCap() {
    return maBangCap;
  }

  public void setMaBangCap(String maBangCap) {
    this.maBangCap = maBangCap;
  }

  public String getTenBangCap() {
    return tenBangCap;
  }

  public void setTenBangCap(String tenBangCap) {
    this.tenBangCap = tenBangCap;
  }
}

