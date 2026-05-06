package com.qlns.identityservice.web;

import com.qlns.identityservice.auth.AuthService;
import com.qlns.identityservice.auth.NotFoundException;
import com.qlns.identityservice.auth.UnauthorizedException;
import com.qlns.identityservice.user.UserController;
import com.qlns.identityservice.user.UserRepository;
import java.util.Map;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Size;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class MeController {
  private final UserRepository userRepository;
  private final AuthService authService;

  public MeController(UserRepository userRepository, AuthService authService) {
    this.userRepository = userRepository;
    this.authService = authService;
  }

  @GetMapping("/me")
  public Map<String, Object> me(Authentication authentication) {
    return Map.of(
        "principal", authentication == null ? null : authentication.getPrincipal(),
        "authorities", authentication == null ? null : authentication.getAuthorities()
    );
  }

  @GetMapping("/me/account")
  public UserController.UserDto myAccount(Authentication authentication) {
    Integer userId = requireUserId(authentication);
    return userRepository.findById(userId)
        .map(UserController.UserDto::fromEntity)
        .orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
  }

  @PutMapping("/me/password")
  public ResponseEntity<?> changePassword(Authentication authentication, @Valid @RequestBody ChangePasswordRequest body) {
    Integer userId = requireUserId(authentication);
    authService.changeOwnPassword(userId, body.currentPassword, body.newPassword);
    return ResponseEntity.noContent().build();
  }

  private static Integer requireUserId(Authentication authentication) {
    if (authentication == null || authentication.getPrincipal() == null) {
      throw new UnauthorizedException("Chưa đăng nhập");
    }
    try {
      return Integer.valueOf(authentication.getPrincipal().toString());
    } catch (NumberFormatException e) {
      throw new UnauthorizedException("Phiên đăng nhập không hợp lệ");
    }
  }

  public static class ChangePasswordRequest {
    @NotBlank
    public String currentPassword;

    @NotBlank
    @Size(min = 6, max = 100)
    public String newPassword;
  }
}

