package com.qlns.hrmservice.education;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EducationLevelRepository extends JpaRepository<EducationLevelEntity, Integer> {
  @Query(
      "select e from EducationLevelEntity e " +
      "where (:kw is null or :kw = '' or " +
      "  lower(e.maTrinhDo) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.tenTrinhDo) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<EducationLevelEntity> search(@Param("kw") String keyword, Pageable pageable);
}

