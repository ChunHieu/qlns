package com.qlns.hrmservice.degree;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DegreeRepository extends JpaRepository<DegreeEntity, Integer> {
  @Query(
      "select d from DegreeEntity d " +
      "where (:kw is null or :kw = '' or " +
      "  lower(d.maBangCap) like lower(concat('%', :kw, '%')) or " +
      "  lower(d.tenBangCap) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<DegreeEntity> search(@Param("kw") String keyword, Pageable pageable);
}

