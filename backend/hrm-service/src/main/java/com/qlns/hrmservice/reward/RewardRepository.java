package com.qlns.hrmservice.reward;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RewardRepository extends JpaRepository<RewardEntity, Integer> {
  boolean existsByLyDoKhenThuongIgnoreCase(String lyDoKhenThuong);
  boolean existsByLyDoKhenThuongIgnoreCaseAndIdNot(String lyDoKhenThuong, Integer id);

  @Query(
      "select r from RewardEntity r " +
      "where (:kw is null or :kw = '' or " +
      "  lower(r.maKhenThuong) like lower(concat('%', :kw, '%')) or " +
      "  lower(r.lyDoKhenThuong) like lower(concat('%', :kw, '%'))" +
      ")"
  )
  Page<RewardEntity> search(@Param("kw") String keyword, Pageable pageable);
}

