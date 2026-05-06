package com.qlns.hrmservice.nationality;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "quoctich")
public class NationalityEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaQuocTich", nullable = false, columnDefinition = "longtext")
  private String maQuocTich;

  @Column(name = "TenQuocTich", nullable = false, length = 100)
  private String tenQuocTich;

  public Integer getId() {
    return id;
  }

  public String getMaQuocTich() {
    return maQuocTich;
  }

  public void setMaQuocTich(String maQuocTich) {
    this.maQuocTich = maQuocTich;
  }

  public String getTenQuocTich() {
    return tenQuocTich;
  }

  public void setTenQuocTich(String tenQuocTich) {
    this.tenQuocTich = tenQuocTich;
  }
}
