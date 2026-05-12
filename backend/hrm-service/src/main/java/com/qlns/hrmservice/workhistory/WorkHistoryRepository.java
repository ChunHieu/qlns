package com.qlns.hrmservice.workhistory;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkHistoryRepository extends JpaRepository<WorkHistoryEntity, Integer> {
  @Query(
      "select w from WorkHistoryEntity w " +
      "where (:employeeId is null or w.nhanVienId = :employeeId) " +
      "and (" +
      "  :keyword is null " +
      "  or lower(w.diaDiem) like lower(concat('%', :keyword, '%')) " +
      "  or lower(w.moTa) like lower(concat('%', :keyword, '%'))" +
      ")"
  )
  Page<WorkHistoryEntity> search(
      @Param("keyword") String keyword,
      @Param("employeeId") Integer employeeId,
      Pageable pageable
  );
}
