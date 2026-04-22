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
    AuthService.LoginResult result = authService.login(req.getUsername(), req.getPassword());
    return ResponseEntity.ok(new LoginResponse(
        result.getAccessToken(),
        result.getRole(),
        result.getUserId(),
        result.getNhanVienId()
    ));
  }

  public static class LoginRequest {
    @NotBlank
    private String username;

    @NotBlank
    private String password;

    public LoginRequest() {}

    public LoginRequest(String username, String password) {
      this.username = username;
      this.password = password;
    }

    public String getUsername() {
      return username;
    }

    public void setUsername(String username) {
      this.username = username;
    }

    public String getPassword() {
      return password;
    }

    public void setPassword(String password) {
      this.password = password;
    }
  }

  public static class LoginResponse {
    private final String accessToken;
    private final String role;
    private final Integer userId;
    private final Integer nhanVienId;

    public LoginResponse(String accessToken, String role, Integer userId, Integer nhanVienId) {
      this.accessToken = accessToken;
      this.role = role;
      this.userId = userId;
      this.nhanVienId = nhanVienId;
    }

    public String getAccessToken() {
      return accessToken;
    }

    public String getRole() {
      return role;
    }

    public Integer getUserId() {
      return userId;
    }

    public Integer getNhanVienId() {
      return nhanVienId;
    }
  }

  @PostMapping("/dev/set-password")
  public ResponseEntity<?> devSetPassword(
      @RequestHeader(value = "X-Dev-Key", required = false) String devKey,
      @Valid @RequestBody DevSetPasswordRequest req
  ) {
    if (devKey == null || !devKey.equals(devProperties.getSetupKey())) {
      return ResponseEntity.status(403).body(new ErrorResponse("Forbidden"));
    }
    authService.setPasswordByUsername(req.getUsername(), req.getNewPassword());
    return ResponseEntity.ok().build();
  }

  public static class DevSetPasswordRequest {
    @NotBlank
    private String username;

    @NotBlank
    private String newPassword;

    public DevSetPasswordRequest() {}

    public DevSetPasswordRequest(String username, String newPassword) {
      this.username = username;
      this.newPassword = newPassword;
    }

    public String getUsername() {
      return username;
    }

    public void setUsername(String username) {
      this.username = username;
    }

    public String getNewPassword() {
      return newPassword;
    }

    public void setNewPassword(String newPassword) {
      this.newPassword = newPassword;
    }
  }

  public static class ErrorResponse {
    private final String message;

    public ErrorResponse(String message) {
      this.message = message;
    }

    public String getMessage() {
      return message;
    }
  }
}

