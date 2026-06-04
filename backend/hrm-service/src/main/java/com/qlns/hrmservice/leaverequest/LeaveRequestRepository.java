package com.qlns.hrmservice.leaverequest;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequestEntity, Integer> {
  @Query(
      "select r from LeaveRequestEntity r " +
      "where (:employeeId is null or r.nhanVienId = :employeeId) " +
      "and (:status is null or r.trangThai = :status) " +
      "and (:requestType is null or r.loaiDon = :requestType) " +
      "and (" +
      "  :keyword is null " +
      "  or lower(r.maDon) like lower(concat('%', :keyword, '%')) " +
      "  or lower(r.lyDo) like lower(concat('%', :keyword, '%')) " +
      "  or lower(coalesce(r.ghiChuDuyet, '')) like lower(concat('%', :keyword, '%'))" +
      ")"
  )
  Page<LeaveRequestEntity> search(
      @Param("keyword") String keyword,
      @Param("employeeId") Integer employeeId,
      @Param("status") String status,
      @Param("requestType") String requestType,
      Pageable pageable
  );
}
