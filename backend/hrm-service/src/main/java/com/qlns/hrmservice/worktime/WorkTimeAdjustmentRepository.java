package com.qlns.hrmservice.worktime;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkTimeAdjustmentRepository extends JpaRepository<WorkTimeAdjustmentEntity, Integer> {
  List<WorkTimeAdjustmentEntity> findByLeaveRequestId(Integer leaveRequestId);
  void deleteByLeaveRequestId(Integer leaveRequestId);

  @Query(
      "select coalesce(sum(case when w.soNgayDieuChinh < 0 then -w.soNgayDieuChinh else 0 end), 0) " +
      "from WorkTimeAdjustmentEntity w where w.thoiGianLamViecId = :workTimeId"
  )
  Double sumApprovedLeaveDaysByWorkTimeId(@Param("workTimeId") Integer workTimeId);

  @Query(
      "select coalesce(sum(case when w.soNgayDieuChinh > 0 then w.soNgayDieuChinh else 0 end), 0) " +
      "from WorkTimeAdjustmentEntity w where w.thoiGianLamViecId = :workTimeId"
  )
  Double sumApprovedOvertimeDaysByWorkTimeId(@Param("workTimeId") Integer workTimeId);
}
