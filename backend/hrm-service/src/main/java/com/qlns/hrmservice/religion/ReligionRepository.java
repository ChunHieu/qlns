package com.qlns.hrmservice.religion;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ReligionRepository extends JpaRepository<ReligionEntity, Integer> {
  @Query(
      "select r from ReligionEntity r " +
      "where (:kw is null or :kw = '' or " +
      "  lower(r.maTonGiao) like lower(concat('%', :kw, '%')) or " +
      "  lower(r.tenTonGiao) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<ReligionEntity> search(@Param("kw") String keyword, Pageable pageable);
}
