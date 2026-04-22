package com.qlns.hrmservice.employee;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeRepository extends JpaRepository<EmployeeEntity, Integer> {
  @Query(
      "select e from EmployeeEntity e " +
      "where (:kw is null or :kw = '' or " +
      "  lower(e.maNv) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.tenNv) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.email) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.sdt) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.cccd) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<EmployeeEntity> search(@Param("kw") String keyword, Pageable pageable);
}

