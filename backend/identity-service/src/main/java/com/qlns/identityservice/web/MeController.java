package com.qlns.identityservice.web;

import java.util.Map;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MeController {
  @GetMapping("/me")
  public Map<String, Object> me(Authentication authentication) {
    return Map.of(
        "principal", authentication == null ? null : authentication.getPrincipal(),
        "authorities", authentication == null ? null : authentication.getAuthorities()
    );
  }
}

