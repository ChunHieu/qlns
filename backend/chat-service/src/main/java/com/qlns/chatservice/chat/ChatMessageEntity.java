package com.qlns.chatservice.chat;

import java.time.LocalDateTime;
import javax.persistence.Column;
import javax.persistence.Entity;
import javax.persistence.GeneratedValue;
import javax.persistence.GenerationType;
import javax.persistence.Id;
import javax.persistence.Table;

@Entity
@Table(name = "chat_message")
public class ChatMessageEntity {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "ID")
  private Integer id;

  @Column(name = "ThreadID", nullable = false)
  private Integer threadId;

  @Column(name = "Sender", nullable = false, length = 20)
  private String sender; // USER | ASSISTANT

  @Column(name = "Content", nullable = false, columnDefinition = "longtext")
  private String content;

  @Column(name = "CreatedAt", nullable = false)
  private LocalDateTime createdAt;

  public Integer getId() { return id; }

  public Integer getThreadId() { return threadId; }
  public void setThreadId(Integer threadId) { this.threadId = threadId; }

  public String getSender() { return sender; }
  public void setSender(String sender) { this.sender = sender; }

  public String getContent() { return content; }
  public void setContent(String content) { this.content = content; }

  public LocalDateTime getCreatedAt() { return createdAt; }
  public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}

