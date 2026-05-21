package com.qlns.hrmservice.contract;

import java.time.LocalDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ContractRepository extends JpaRepository<ContractEntity, Integer> {
  @Query(
      "select c from ContractEntity c " +
      "where (:employeeId is null or c.nhanVienId = :employeeId) " +
      "and (" +
      "  :keyword is null " +
      "  or lower(c.maHopDong) like lower(concat('%', :keyword, '%')) " +
      "  or lower(coalesce(c.moTa, '')) like lower(concat('%', :keyword, '%'))" +
      ")"
  )
  Page<ContractEntity> search(
      @Param("keyword") String keyword,
      @Param("employeeId") Integer employeeId,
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
}

