package com.qlns.hrmservice.nationality;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NationalityRepository extends JpaRepository<NationalityEntity, Integer> {
  @Query(
      "select n from NationalityEntity n " +
      "where (:kw is null or :kw = '' or " +
      "  lower(n.maQuocTich) like lower(concat('%', :kw, '%')) or " +
      "  lower(n.tenQuocTich) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<NationalityEntity> search(@Param("kw") String keyword, Pageable pageable);
}
