package com.qlns.hrmservice.department;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DepartmentRepository extends JpaRepository<DepartmentEntity, Integer> {
  @Query(
      "select d from DepartmentEntity d " +
      "where (:kw is null or :kw = '' or " +
      "  lower(d.maPhongBan) like lower(concat('%', :kw, '%')) or " +
      "  lower(d.tenPhongBan) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<DepartmentEntity> search(@Param("kw") String keyword, Pageable pageable);
}

