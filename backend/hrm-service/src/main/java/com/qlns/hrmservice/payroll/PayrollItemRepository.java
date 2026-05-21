package com.qlns.hrmservice.payroll;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PayrollItemRepository extends JpaRepository<PayrollItemEntity, Integer> {
  List<PayrollItemEntity> findByLuongIdOrderByIdAsc(Integer luongId);
  List<PayrollItemEntity> findByLuongIdInOrderByLuongIdAscIdAsc(Collection<Integer> luongIds);
  long countByLoaiAndRefId(String loai, Integer refId);
  void deleteByLuongId(Integer luongId);
}
