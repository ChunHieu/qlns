package com.qlns.chatservice.ai;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.ai")
public class AiProperties {
  private Boolean enabled = false;
  private String baseUrl;
  private String apiKey;
  private String model;
  private Integer timeoutMs = 20000;

  public Boolean getEnabled() { return enabled; }
  public void setEnabled(Boolean enabled) { this.enabled = enabled; }

  public String getBaseUrl() { return baseUrl; }
  public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }

  public String getApiKey() { return apiKey; }
  public void setApiKey(String apiKey) { this.apiKey = apiKey; }

  public String getModel() { return model; }
  public void setModel(String model) { this.model = model; }

  public Integer getTimeoutMs() { return timeoutMs; }
  public void setTimeoutMs(Integer timeoutMs) { this.timeoutMs = timeoutMs; }
}
