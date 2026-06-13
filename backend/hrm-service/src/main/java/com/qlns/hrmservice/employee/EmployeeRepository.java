package com.qlns.hrmservice.employee;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeRepository extends JpaRepository<EmployeeEntity, Integer> {
  long countByPhongBanId(Integer phongBanId);
  long countByBangCapId(Integer bangCapId);
  long countByChucVuId(Integer chucVuId);
  long countByChuyenMonId(Integer chuyenMonId);
  long countByTrinhDoId(Integer trinhDoId);
  long countByDanTocId(Integer danTocId);
  long countByQuocTichId(Integer quocTichId);
  long countByTonGiaoId(Integer tonGiaoId);

  @Query(
      "select e from EmployeeEntity e " +
      "where (:kw is null or :kw = '' or " +
      "  lower(e.maNv) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.tenNv) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.email) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.sdt) like lower(concat('%', :kw, '%')) or " +
      "  lower(e.cccd) like lower(concat('%', :kw, '%'))" +
      ") " +
      "and (:phongBanId is null or e.phongBanId = :phongBanId) " +
      "and (:chucVuId is null or e.chucVuId = :chucVuId) " +
      "and (:gioiTinh is null or :gioiTinh = '' or lower(e.gioiTinh) = lower(:gioiTinh))"
  )
  Page<EmployeeEntity> search(
      @Param("kw") String keyword,
      @Param("phongBanId") Integer phongBanId,
      @Param("chucVuId") Integer chucVuId,
      @Param("gioiTinh") String gioiTinh,
      Pageable pageable
  );

  @Query("select max(e.id) from EmployeeEntity e")
  Integer findMaxId();

  @Query(
      "select e from EmployeeEntity e " +
      "where not exists (" +
      "  select 1 from ContractEntity c where c.nhanVienId = e.id" +
      ") " +
      "order by e.tenNv asc"
  )
  java.util.List<EmployeeEntity> findEmployeesWithoutContracts();
}

