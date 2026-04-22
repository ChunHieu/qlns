package com.qlns.hrmservice.position;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PositionRepository extends JpaRepository<PositionEntity, Integer> {
  @Query(
      "select p from PositionEntity p " +
      "where (:kw is null or :kw = '' or " +
      "  lower(p.maChucVu) like lower(concat('%', :kw, '%')) or " +
      "  lower(p.tenChucVu) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<PositionEntity> search(@Param("kw") String keyword, Pageable pageable);
}

