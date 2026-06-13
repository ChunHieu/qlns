package com.qlns.hrmservice.workhistory;

import java.time.LocalDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkHistoryRepository extends JpaRepository<WorkHistoryEntity, Integer> {
  long countByChucVuId(Integer chucVuId);
  java.util.Optional<WorkHistoryEntity> findByHopDongId(Integer hopDongId);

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

  @Query(
      "select count(w) from WorkHistoryEntity w " +
      "where w.nhanVienId = :employeeId " +
      "and w.tuNgay <= :newEnd " +
      "and :newStart <= coalesce(w.denNgay, :maxDate)"
  )
  long countOverlapped(
      @Param("employeeId") Integer employeeId,
      @Param("newStart") LocalDateTime newStart,
      @Param("newEnd") LocalDateTime newEnd,
      @Param("maxDate") LocalDateTime maxDate
  );

  @Query(
      "select count(w) from WorkHistoryEntity w " +
      "where w.nhanVienId = :employeeId " +
      "and w.id <> :id " +
      "and w.tuNgay <= :newEnd " +
      "and :newStart <= coalesce(w.denNgay, :maxDate)"
  )
  long countOverlappedExcludingId(
      @Param("employeeId") Integer employeeId,
      @Param("id") Integer id,
      @Param("newStart") LocalDateTime newStart,
      @Param("newEnd") LocalDateTime newEnd,
      @Param("maxDate") LocalDateTime maxDate
  );

  @Query(
      "select w from WorkHistoryEntity w " +
      "where w.nhanVienId = :employeeId " +
      "and (:excludeContractId is null or w.hopDongId is null or w.hopDongId <> :excludeContractId) " +
      "and w.tuNgay <= :newEnd " +
      "and :newStart <= coalesce(w.denNgay, :maxDate)"
  )
  java.util.List<WorkHistoryEntity> findOverlappedForEmployeeExcludingContract(
      @Param("employeeId") Integer employeeId,
      @Param("excludeContractId") Integer excludeContractId,
      @Param("newStart") LocalDateTime newStart,
      @Param("newEnd") LocalDateTime newEnd,
      @Param("maxDate") LocalDateTime maxDate
  );
}
