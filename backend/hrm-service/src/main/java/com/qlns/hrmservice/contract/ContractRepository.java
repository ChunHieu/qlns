package com.qlns.hrmservice.contract;

import java.time.LocalDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ContractRepository extends JpaRepository<ContractEntity, Integer> {
  boolean existsByNhanVienId(Integer nhanVienId);

  java.util.List<ContractEntity> findByNhanVienIdOrderByNgayKyDesc(Integer nhanVienId);
  java.util.List<ContractEntity> findByNhanVienIdOrderByNgayKyAsc(Integer nhanVienId);
  java.util.List<ContractEntity> findByNhanVienIdOrderByNgayVaoLamDesc(Integer nhanVienId);

  boolean existsByNhanVienIdAndNgayVaoLamLessThanEqualAndNgayKetThucGreaterThanEqual(
      Integer nhanVienId,
      LocalDateTime tuNgay,
      LocalDateTime denNgay
  );

  @Query(
      "select c from ContractEntity c " +
      "where (:employeeId is null or c.nhanVienId = :employeeId) " +
      "and (" +
      "  :keyword is null " +
      "  or lower(c.maHopDong) like lower(concat('%', :keyword, '%')) " +
      "  or lower(coalesce(c.moTa, '')) like lower(concat('%', :keyword, '%'))" +
      ") " +
      "and (:status is null or :status = '' or upper(c.trangThai) = upper(:status))"
  )
  Page<ContractEntity> search(
      @Param("keyword") String keyword,
      @Param("employeeId") Integer employeeId,
      @Param("status") String status,
      Pageable pageable
  );

  boolean existsByNhanVienIdAndNgayVaoLamLessThanAndNgayKetThucGreaterThan(
      Integer nhanVienId,
      LocalDateTime ngayKetThucMoi,
      LocalDateTime ngayVaoLamMoi
  );

  boolean existsByNhanVienIdAndNgayVaoLamLessThanAndNgayKetThucGreaterThanAndIdNot(
      Integer nhanVienId,
      LocalDateTime ngayKetThucMoi,
      LocalDateTime ngayVaoLamMoi,
      Integer id
  );

  boolean existsByNhanVienIdAndTrangThaiAndNgayKyLessThanEqualAndNgayKetThucGreaterThanEqual(
      Integer nhanVienId,
      String trangThai,
      LocalDateTime tuNgay,
      LocalDateTime denNgay
  );
}

