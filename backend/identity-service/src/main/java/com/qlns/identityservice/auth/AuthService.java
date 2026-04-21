package com.qlns.identityservice.auth;

import com.qlns.identityservice.security.JwtService;
import com.qlns.identityservice.user.UserEntity;
import com.qlns.identityservice.user.UserRepository;
import java.util.Optional;
import javax.transaction.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
  private final UserRepository userRepository;
  private final PasswordEncoder passwordEncoder;
  private final JwtService jwtService;

  public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
    this.userRepository = userRepository;
    this.passwordEncoder = passwordEncoder;
    this.jwtService = jwtService;
  }

  public LoginResult login(String username, String password) {
    Optional<UserEntity> userOpt = userRepository.findByTenDangNhap(username);
    if (userOpt.isEmpty()) {
      throw new UnauthorizedException("Sai tên đăng nhập hoặc mật khẩu");
    }

    UserEntity user = userOpt.get();
    if (!passwordEncoder.matches(password, user.getMatKhau())) {
      throw new UnauthorizedException("Sai tên đăng nhập hoặc mật khẩu");
    }

    String role = mapRole(user.getQuyen());
    String token = jwtService.generateAccessToken(user.getId(), user.getNhanVienId(), user.getTenDangNhap(), role);
    return new LoginResult(token, role, user.getId(), user.getNhanVienId());
  }

  @Transactional
  public void setPasswordByUsername(String username, String newPassword) {
    Optional<UserEntity> userOpt = userRepository.findByTenDangNhap(username);
    if (userOpt.isEmpty()) {
      throw new NotFoundException("Không tìm thấy user theo TenDangNhap");
    }
    UserEntity user = userOpt.get();
    user.setMatKhau(passwordEncoder.encode(newPassword));
    userRepository.save(user);
  }

  private String mapRole(Integer quyen) {
    // Skeleton mapping. Điều chỉnh theo nghiệp vụ của bạn.
    if (quyen == null) return "EMPLOYEE";
    return switch (quyen) {
      case 1 -> "ADMIN";
      case 2 -> "HR";
      default -> "EMPLOYEE";
    };
  }

  public record LoginResult(String accessToken, String role, Integer userId, Integer nhanVienId) {}
}

