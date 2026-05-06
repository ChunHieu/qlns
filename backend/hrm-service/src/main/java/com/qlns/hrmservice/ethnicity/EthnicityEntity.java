package com.qlns.hrmservice.ethnicity;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "dantoc")
public class EthnicityEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaDanToc", nullable = false, columnDefinition = "longtext")
  private String maDanToc;

  @Column(name = "TenDanToc", nullable = false, length = 100)
  private String tenDanToc;

  public Integer getId() {
    return id;
  }

  public String getMaDanToc() {
    return maDanToc;
  }

  public void setMaDanToc(String maDanToc) {
    this.maDanToc = maDanToc;
  }

  public String getTenDanToc() {
    return tenDanToc;
  }

  public void setTenDanToc(String tenDanToc) {
    this.tenDanToc = tenDanToc;
  }
}
