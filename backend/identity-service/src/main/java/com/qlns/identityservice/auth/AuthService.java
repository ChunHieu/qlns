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
    String storedHash = user.getMatKhau();
    if (storedHash == null || storedHash.trim().isEmpty()) {
      throw new UnauthorizedException("Tài khoản chưa được thiết lập mật khẩu");
    }

    try {
      if (!passwordEncoder.matches(password, storedHash)) {
        throw new UnauthorizedException("Sai tên đăng nhập hoặc mật khẩu");
      }
    } catch (IllegalArgumentException ex) {
      // e.g. stored hash invalid format or raw password null
      throw new UnauthorizedException("Tài khoản chưa được thiết lập mật khẩu");
    }

    if (user.getNhanVienId() == null) {
      throw new UnauthorizedException("Tài khoản chưa được gán nhân viên");
    }

    if (user.getQuyen() == null) {
      throw new UnauthorizedException("Tài khoản chưa được gán quyền");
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

  @Transactional
  public void changeOwnPassword(Integer userId, String currentPassword, String newPassword) {
    if (newPassword == null || newPassword.length() < 6) {
      throw new IllegalArgumentException("Mật khẩu mới tối thiểu 6 ký tự");
    }
    UserEntity user = userRepository.findById(userId).orElseThrow(() -> new NotFoundException("Không tìm thấy tài khoản"));
    String storedHash = user.getMatKhau();
    if (storedHash == null || storedHash.isBlank()) {
      throw new UnauthorizedException("Tài khoản chưa được thiết lập mật khẩu");
    }
    if (!passwordEncoder.matches(currentPassword, storedHash)) {
      throw new UnauthorizedException("Mật khẩu hiện tại không đúng");
    }
    user.setMatKhau(passwordEncoder.encode(newPassword));
    userRepository.save(user);
  }

  private String mapRole(Integer quyen) {
    // Skeleton mapping. Điều chỉnh theo nghiệp vụ của bạn.
    if (quyen == null) {
      return "EMPLOYEE";
    }
    if (quyen == 1) {
      return "ADMIN";
    }
    if (quyen == 2) {
      return "HR";
    }
    return "EMPLOYEE";
  }

  public static class LoginResult {
    private final String accessToken;
    private final String role;
    private final Integer userId;
    private final Integer nhanVienId;

    public LoginResult(String accessToken, String role, Integer userId, Integer nhanVienId) {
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
}

