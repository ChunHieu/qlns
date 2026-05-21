package com.qlns.hrmservice.employee;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmployeeDegreeRepository extends JpaRepository<EmployeeDegreeEntity, Integer> {
  List<EmployeeDegreeEntity> findByNhanVienIdOrderByIdAsc(Integer nhanVienId);
  void deleteByNhanVienId(Integer nhanVienId);
}
