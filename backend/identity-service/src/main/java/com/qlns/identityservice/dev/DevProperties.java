package com.qlns.identityservice.dev;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.dev")
public class DevProperties {
  private String setupKey;

  public String getSetupKey() {
    return setupKey;
  }

  public void setSetupKey(String setupKey) {
    this.setupKey = setupKey;
  }
}

