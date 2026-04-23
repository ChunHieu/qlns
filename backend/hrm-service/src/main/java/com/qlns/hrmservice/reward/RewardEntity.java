package com.qlns.hrmservice.reward;

import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "khenthuong")
public class RewardEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "MaKhenThuong", nullable = false)
  private String maKhenThuong;

  @Column(name = "LyDoKhenThuong", nullable = false, length = 100)
  private String lyDoKhenThuong;

  @Column(name = "SoTienKhenThuong", nullable = false)
  private Integer soTienKhenThuong;

  public Integer getId() {
    return id;
  }

  public String getMaKhenThuong() {
    return maKhenThuong;
  }

  public void setMaKhenThuong(String maKhenThuong) {
    this.maKhenThuong = maKhenThuong;
  }

  public String getLyDoKhenThuong() {
    return lyDoKhenThuong;
  }

  public void setLyDoKhenThuong(String lyDoKhenThuong) {
    this.lyDoKhenThuong = lyDoKhenThuong;
  }

  public Integer getSoTienKhenThuong() {
    return soTienKhenThuong;
  }

  public void setSoTienKhenThuong(Integer soTienKhenThuong) {
    this.soTienKhenThuong = soTienKhenThuong;
  }
}

