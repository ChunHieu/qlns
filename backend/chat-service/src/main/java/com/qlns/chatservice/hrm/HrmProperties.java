package com.qlns.chatservice.hrm;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.hrm")
public class HrmProperties {
  private String baseUrl;
  private Integer maxPageSize = 50;

  public String getBaseUrl() { return baseUrl; }
  public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }

  public Integer getMaxPageSize() { return maxPageSize; }
  public void setMaxPageSize(Integer maxPageSize) { this.maxPageSize = maxPageSize; }
}
