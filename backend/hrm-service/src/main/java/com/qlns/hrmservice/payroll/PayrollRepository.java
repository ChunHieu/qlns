package com.qlns.hrmservice.payroll;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PayrollRepository extends JpaRepository<PayrollEntity, Integer> {
  long countByChucVuId(Integer chucVuId);
  boolean existsByNhanVienIdAndThoiGianLamViecId(Integer nhanVienId, Integer thoiGianLamViecId);
  boolean existsByNhanVienIdAndThoiGianLamViecIdAndIdNot(Integer nhanVienId, Integer thoiGianLamViecId, Integer id);
  java.util.List<PayrollEntity> findByThoiGianLamViecId(Integer thoiGianLamViecId);
  java.util.List<PayrollEntity> findByNhanVienIdOrderByIdDesc(Integer nhanVienId);

  @Query(
      "select p from PayrollEntity p " +
      "where (:employeeId is null or p.nhanVienId = :employeeId) and " +
      "(:kw is null or :kw = '' or " +
      "  lower(p.phuongThucThanhToan) like lower(concat('%', :kw, '%')) or " +
      "  lower(p.tenPhuCapId) like lower(concat('%', :kw, '%')) or " +
      "  lower(p.tenKhoanTruId) like lower(concat('%', :kw, '%')) or " +
      "  lower(p.lyDoKhenThuongId) like lower(concat('%', :kw, '%'))" +
      ") and " +
      "(:paymentMethod is null or :paymentMethod = '' or lower(p.phuongThucThanhToan) = lower(:paymentMethod)) and " +
      "(:paidFrom is null or p.ngayThanhToan >= :paidFrom) and " +
      "(:paidTo is null or p.ngayThanhToan < :paidTo)"
  )
  Page<PayrollEntity> search(
      @Param("kw") String keyword,
      @Param("employeeId") Integer employeeId,
      @Param("paymentMethod") String paymentMethod,
      @Param("paidFrom") java.time.LocalDateTime paidFrom,
      @Param("paidTo") java.time.LocalDateTime paidTo,
      Pageable pageable
  );
}

