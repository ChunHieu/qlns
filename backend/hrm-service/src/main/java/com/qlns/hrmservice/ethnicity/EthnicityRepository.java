package com.qlns.hrmservice.ethnicity;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EthnicityRepository extends JpaRepository<EthnicityEntity, Integer> {
  @Query(
      "select e from EthnicityEntity e " +
      "where (:kw is null or :kw = '' or " +
      "  lower(e.maDanToc) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.tenDanToc) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<EthnicityEntity> search(@Param("kw") String keyword, Pageable pageable);
}
