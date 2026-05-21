package com.qlns.hrmservice.deduction;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DeductionRepository extends JpaRepository<DeductionEntity, Integer> {
  boolean existsByTenKhoanTruIgnoreCase(String tenKhoanTru);
  boolean existsByTenKhoanTruIgnoreCaseAndIdNot(String tenKhoanTru, Integer id);

  @Query(
      "select d from DeductionEntity d " +
      "where (:kw is null or :kw = '' or " +
      "  lower(d.maKhoanTru) like lower(concat('%', :kw, '%')) or " +
      "  lower(d.tenKhoanTru) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<DeductionEntity> search(@Param("kw") String keyword, Pageable pageable);
}
