package com.qlns.identityservice.web;

import com.qlns.identityservice.auth.AuthService;
import com.qlns.identityservice.dev.DevProperties;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {
  private final AuthService authService;
  private final DevProperties devProperties;

  public AuthController(AuthService authService, DevProperties devProperties) {
    this.authService = authService;
    this.devProperties = devProperties;
  }

  @PostMapping("/login")
  public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest req) {
    AuthService.LoginResult result = authService.login(req.username(), req.password());
    return ResponseEntity.ok(new LoginResponse(result.accessToken(), result.role(), result.userId(), result.nhanVienId()));
  }

  public record LoginRequest(@NotBlank String username, @NotBlank String password) {}

  public record LoginResponse(String accessToken, String role, Integer userId, Integer nhanVienId) {}

  @PostMapping("/dev/set-password")
  public ResponseEntity<?> devSetPassword(
      @RequestHeader(value = "X-Dev-Key", required = false) String devKey,
      @Valid @RequestBody DevSetPasswordRequest req
  ) {
    if (devKey == null || !devKey.equals(devProperties.getSetupKey())) {
      return ResponseEntity.status(403).body(new ErrorResponse("Forbidden"));
    }
    authService.setPasswordByUsername(req.username(), req.newPassword());
    return ResponseEntity.ok().build();
  }

  public record DevSetPasswordRequest(@NotBlank String username, @NotBlank String newPassword) {}

  public record ErrorResponse(String message) {}
}

