package com.qlns.hrmservice.specialty;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SpecialtyRepository extends JpaRepository<SpecialtyEntity, Integer> {
  @Query(
      "select s from SpecialtyEntity s " +
      "where (:kw is null or :kw = '' or " +
      "  lower(s.maChuyenMon) like lower(concat('%', :kw, '%')) or " +
      "  lower(s.tenChuyenMon) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<SpecialtyEntity> search(@Param("kw") String keyword, Pageable pageable);
}

