package com.qlns.hrmservice.businesstrip;

import java.time.LocalDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface BusinessTripRepository extends JpaRepository<BusinessTripEntity, Integer> {
  @Query(
      "select b from BusinessTripEntity b " +
      "where (:employeeId is null or b.nhanVienId = :employeeId) " +
      "and (:status is null or b.trangThai = :status) " +
      "and (" +
      "  :keyword is null " +
      "  or lower(b.maCongTac) like lower(concat('%', :keyword, '%')) " +
      "  or lower(b.diaDiem) like lower(concat('%', :keyword, '%')) " +
      "  or lower(b.mucDich) like lower(concat('%', :keyword, '%'))" +
      ")"
  )
  Page<BusinessTripEntity> search(
      @Param("keyword") String keyword,
      @Param("employeeId") Integer employeeId,
      @Param("status") Boolean status,
      Pageable pageable
  );

  boolean existsByNhanVienIdAndNgayBatDauLessThanAndNgayKetThucGreaterThan(
      Integer nhanVienId,
      LocalDateTime ngayKetThucMoi,
      LocalDateTime ngayBatDauMoi
  );

  boolean existsByNhanVienIdAndNgayBatDauLessThanAndNgayKetThucGreaterThanAndIdNot(
      Integer nhanVienId,
      LocalDateTime ngayKetThucMoi,
      LocalDateTime ngayBatDauMoi,
      Integer id
  );
}

