package com.qlns.chatservice.chat;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "chat_thread")
public class ChatThreadEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "OwnerNhanVienID", nullable = false)
  private Integer ownerNhanVienId;

  @Column(name = "Title", nullable = false, length = 255)
  private String title;

  @Column(name = "CreatedAt", nullable = false)
  private LocalDateTime createdAt;

  @Column(name = "UpdatedAt", nullable = false)
  private LocalDateTime updatedAt;

  public Integer getId() { return id; }

  public Integer getOwnerNhanVienId() { return ownerNhanVienId; }
  public void setOwnerNhanVienId(Integer ownerNhanVienId) { this.ownerNhanVienId = ownerNhanVienId; }

  public String getTitle() { return title; }
  public void setTitle(String title) { this.title = title; }

  public LocalDateTime getCreatedAt() { return createdAt; }
  public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

  public LocalDateTime getUpdatedAt() { return updatedAt; }
  public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}

