package com.qlns.hrmservice.education;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "trinhdo")
public class EducationLevelEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaTrinhDo", nullable = false)
  private String maTrinhDo;

  @Column(name = "TenTrinhDo", nullable = false, length = 100)
  private String tenTrinhDo;

  public Integer getId() {
    return id;
  }

  public String getMaTrinhDo() {
    return maTrinhDo;
  }

  public void setMaTrinhDo(String maTrinhDo) {
    this.maTrinhDo = maTrinhDo;
  }

  public String getTenTrinhDo() {
    return tenTrinhDo;
  }

  public void setTenTrinhDo(String tenTrinhDo) {
    this.tenTrinhDo = tenTrinhDo;
  }
}

