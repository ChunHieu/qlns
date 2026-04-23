package com.qlns.identityservice.user;

import com.qlns.identityservice.auth.NotFoundException;
import java.util.Optional;
import javax.validation.Valid;
import javax.validation.constraints.Min;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users")
public class UserController {
  private final UserRepository repo;
  private final PasswordEncoder passwordEncoder;

  public UserController(UserRepository repo, PasswordEncoder passwordEncoder) {
    this.repo = repo;
    this.passwordEncoder = passwordEncoder;
  }

  @GetMapping
  public Page<UserDto> list(
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    if (keyword == null || keyword.trim().isEmpty()) {
      return repo.findAll(pageable).map(UserDto::fromEntity);
    }
    String kw = keyword.trim().toLowerCase();
    return repo.search(kw, pageable).map(UserDto::fromEntity);
  }

  @GetMapping("/{id}")
  public UserDto detail(@PathVariable("id") Integer id) {
    UserEntity u = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy user"));
    return UserDto.fromEntity(u);
  }

  @PostMapping
  public ResponseEntity<UserDto> create(@Valid @RequestBody CreateUserRequest req) {
    Optional<UserEntity> existing = repo.findByTenDangNhap(req.tenDangNhap);
    if (existing.isPresent()) {
      return ResponseEntity.status(409).body(UserDto.fromEntity(existing.get()));
    }

    UserEntity u = new UserEntity();
    u.setNhanVienId(req.nhanVienId);
    u.setEmailId(req.emailId);
    u.setSdtId(req.sdtId);
    u.setDiaChiId(req.diaChiId);
    u.setTenDangNhap(req.tenDangNhap);
    u.setQuyen(req.quyen);
    u.setMatKhau(passwordEncoder.encode(req.password));
    UserEntity saved = repo.save(u);
    return ResponseEntity.status(HttpStatus.CREATED).body(UserDto.fromEntity(saved));
  }

  @PutMapping("/{id}")
  public UserDto update(@PathVariable("id") Integer id, @Valid @RequestBody UpdateUserRequest req) {
    UserEntity u = repo.findById(id).orElseThrow(() -> new NotFoundException("Không tìm thấy user"));
    u.setNhanVienId(req.nhanVienId);
    u.setEmailId(req.emailId);
    u.setSdtId(req.sdtId);
    u.setDiaChiId(req.diaChiId);
    u.setTenDangNhap(req.tenDangNhap);
    u.setQuyen(req.quyen);
    if (req.newPassword != null && !req.newPassword.trim().isEmpty()) {
      u.setMatKhau(passwordEncoder.encode(req.newPassword));
    }
    UserEntity saved = repo.save(u);
    return UserDto.fromEntity(saved);
  }

  @DeleteMapping("/{id}")
  public ResponseEntity<?> delete(@PathVariable("id") Integer id) {
    if (!repo.existsById(id)) {
      throw new NotFoundException("Không tìm thấy user");
    }
    repo.deleteById(id);
    return ResponseEntity.noContent().build();
  }

  public static class CreateUserRequest {
    @NotNull
    public Integer nhanVienId;

    @Size(max = 255)
    public String emailId;

    @Size(max = 50)
    public String sdtId;

    @Size(max = 255)
    public String diaChiId;

    @NotBlank
    @Size(max = 50)
    public String tenDangNhap;

    @NotBlank
    @Size(min = 6, max = 100)
    public String password;

    @NotNull
    @Min(0)
    public Integer quyen;
  }

  public static class UpdateUserRequest {
    @NotNull
    public Integer nhanVienId;

    @Size(max = 255)
    public String emailId;

    @Size(max = 50)
    public String sdtId;

    @Size(max = 255)
    public String diaChiId;

    @NotBlank
    @Size(max = 50)
    public String tenDangNhap;

    @Size(min = 6, max = 100)
    public String newPassword;

    @NotNull
    @Min(0)
    public Integer quyen;
  }

  public static class UserDto {
    public Integer id;
    public Integer nhanVienId;
    public String emailId;
    public String sdtId;
    public String diaChiId;
    public String tenDangNhap;
    public Integer quyen;

    public static UserDto fromEntity(UserEntity u) {
      UserDto dto = new UserDto();
      dto.id = u.getId();
      dto.nhanVienId = u.getNhanVienId();
      dto.emailId = u.getEmailId();
      dto.sdtId = u.getSdtId();
      dto.diaChiId = u.getDiaChiId();
      dto.tenDangNhap = u.getTenDangNhap();
      dto.quyen = u.getQuyen();
      return dto;
    }
  }
}

