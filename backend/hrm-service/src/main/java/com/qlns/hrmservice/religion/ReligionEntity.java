package com.qlns.hrmservice.religion;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "tongiao")
public class ReligionEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaTonGiao", nullable = false, columnDefinition = "longtext")
  private String maTonGiao;

  @Column(name = "TenTonGiao", nullable = false, length = 100)
  private String tenTonGiao;

  public Integer getId() {
    return id;
  }

  public String getMaTonGiao() {
    return maTonGiao;
  }

  public void setMaTonGiao(String maTonGiao) {
    this.maTonGiao = maTonGiao;
  }

  public String getTenTonGiao() {
    return tenTonGiao;
  }

  public void setTenTonGiao(String tenTonGiao) {
    this.tenTonGiao = tenTonGiao;
  }
}
