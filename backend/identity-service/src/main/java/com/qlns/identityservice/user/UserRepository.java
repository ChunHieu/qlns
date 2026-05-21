package com.qlns.identityservice.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<UserEntity, Integer> {
  Optional<UserEntity> findByTenDangNhap(String tenDangNhap);
  boolean existsByTenDangNhapIgnoreCase(String tenDangNhap);
  boolean existsByTenDangNhapIgnoreCaseAndIdNot(String tenDangNhap, Integer id);

  @Query(
      "select u from UserEntity u " +
      "where lower(u.tenDangNhap) like concat('%', :kw, '%') " +
      "or cast(u.nhanVienId as string) like concat('%', :kw, '%') " +
      "or lower(coalesce(u.emailId, '')) like concat('%', :kw, '%') " +
      "or lower(coalesce(u.sdtId, '')) like concat('%', :kw, '%')"
  )
  Page<UserEntity> search(@Param("kw") String keywordLower, Pageable pageable);
}

