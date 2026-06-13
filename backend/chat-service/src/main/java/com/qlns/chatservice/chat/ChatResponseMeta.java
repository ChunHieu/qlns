package com.qlns.chatservice.chat;

public class ChatResponseMeta {
  private String sourceType;
  private String intent;
  private Integer employeeId;
  private boolean selfScope;
  private String timeLabel;

  public String getSourceType() { return sourceType; }
  public void setSourceType(String sourceType) { this.sourceType = sourceType; }

  public String getIntent() { return intent; }
  public void setIntent(String intent) { this.intent = intent; }

  public Integer getEmployeeId() { return employeeId; }
  public void setEmployeeId(Integer employeeId) { this.employeeId = employeeId; }

  public boolean isSelfScope() { return selfScope; }
  public void setSelfScope(boolean selfScope) { this.selfScope = selfScope; }

  public String getTimeLabel() { return timeLabel; }
  public void setTimeLabel(String timeLabel) { this.timeLabel = timeLabel; }
}
