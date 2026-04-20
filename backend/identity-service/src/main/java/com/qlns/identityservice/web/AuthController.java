package com.qlns.identityservice.web;

import com.qlns.identityservice.auth.AuthService;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {
  private final AuthService authService;

  public AuthController(AuthService authService) {
    this.authService = authService;
  }

  @PostMapping("/login")
  public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest req) {
    AuthService.LoginResult result = authService.login(req.username(), req.password());
    return ResponseEntity.ok(new LoginResponse(result.accessToken(), result.role(), result.userId(), result.nhanVienId()));
  }

  public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

  public record LoginResponse(String accessToken, String role, Integer userId, Integer nhanVienId) {}
}

