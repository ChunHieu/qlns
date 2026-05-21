package com.qlns.hrmservice.allowance;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AllowanceRepository extends JpaRepository<AllowanceEntity, Integer> {
  boolean existsByTenPhuCapIgnoreCase(String tenPhuCap);
  boolean existsByTenPhuCapIgnoreCaseAndIdNot(String tenPhuCap, Integer id);

  @Query(
      "select a from AllowanceEntity a " +
      "where (:kw is null or :kw = '' or lower(a.tenPhuCap) like lower(concat('%', :kw, '%')))"
  )
  Page<AllowanceEntity> search(@Param("kw") String keyword, Pageable pageable);
}
