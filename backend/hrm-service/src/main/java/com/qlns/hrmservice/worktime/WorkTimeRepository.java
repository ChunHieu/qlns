package com.qlns.hrmservice.worktime;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkTimeRepository extends JpaRepository<WorkTimeEntity, Integer> {
  boolean existsByNhanVienIdAndThang(Integer nhanVienId, LocalDate thang);
  boolean existsByNhanVienIdAndThangAndIdNot(Integer nhanVienId, LocalDate thang, Integer id);
  WorkTimeEntity findFirstByNhanVienIdAndThang(Integer nhanVienId, LocalDate thang);
  List<WorkTimeEntity> findByNhanVienIdOrderByIdDesc(Integer nhanVienId);

  @Query(
      "select w from WorkTimeEntity w " +
      "where (:employeeId is null or w.nhanVienId = :employeeId) " +
      "and (:thangNam is null or :thangNam = '' or w.thangNam = :thangNam)"
  )
  Page<WorkTimeEntity> search(@Param("employeeId") Integer employeeId, @Param("thangNam") String thangNam, Pageable pageable);
}

