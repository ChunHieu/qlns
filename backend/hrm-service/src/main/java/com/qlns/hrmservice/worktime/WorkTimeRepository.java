package com.qlns.hrmservice.worktime;

import java.time.LocalDate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkTimeRepository extends JpaRepository<WorkTimeEntity, Integer> {
  boolean existsByNhanVienIdAndThang(Integer nhanVienId, LocalDate thang);
  boolean existsByNhanVienIdAndThangAndIdNot(Integer nhanVienId, LocalDate thang, Integer id);

  @Query(
      "select w from WorkTimeEntity w " +
      "where (:employeeId is null or w.nhanVienId = :employeeId)"
  )
  Page<WorkTimeEntity> search(@Param("employeeId") Integer employeeId, Pageable pageable);
}

