package com.qlns.apigateway.security;

import java.util.ArrayList;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "app.security.jwt")
public class JwtProperties {
  private String secret;
  private List<String> whitelistPrefixes = new ArrayList<>();

  public String getSecret() {
    return secret;
  }

  public void setSecret(String secret) {
    this.secret = secret;
  }

  public List<String> getWhitelistPrefixes() {
    return whitelistPrefixes;
  }

  public void setWhitelistPrefixes(List<String> whitelistPrefixes) {
    this.whitelistPrefixes = whitelistPrefixes;
  }
}

