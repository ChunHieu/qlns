package com.qlns.hrmservice.worktime;

import com.qlns.hrmservice.leaverequest.LeaveRequestEntity;
import com.qlns.hrmservice.payroll.PayrollRecalculationService;
import com.qlns.hrmservice.workhistory.EffectiveWorkPhaseService;
import com.qlns.hrmservice.web.ConflictException;
import com.qlns.hrmservice.web.NotFoundException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class WorkTimeAdjustmentService {
  private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("MM/yyyy");

  private final WorkTimeRepository workTimeRepo;
  private final WorkTimeAdjustmentRepository adjustmentRepo;
  private final PayrollRecalculationService payrollRecalculationService;
  private final EffectiveWorkPhaseService effectiveWorkPhaseService;

  public WorkTimeAdjustmentService(
      WorkTimeRepository workTimeRepo,
      WorkTimeAdjustmentRepository adjustmentRepo,
      PayrollRecalculationService payrollRecalculationService,
      EffectiveWorkPhaseService effectiveWorkPhaseService
  ) {
    this.workTimeRepo = workTimeRepo;
    this.adjustmentRepo = adjustmentRepo;
    this.payrollRecalculationService = payrollRecalculationService;
    this.effectiveWorkPhaseService = effectiveWorkPhaseService;
  }

  @Transactional
  public void applyApprovedRequest(LeaveRequestEntity request) {
    adjustmentRepo.deleteByLeaveRequestId(request.getId());
    List<WorkTimeAdjustmentEntity> adjustments = buildAdjustments(request);
    adjustmentRepo.saveAll(adjustments);
    for (WorkTimeAdjustmentEntity adjustment : adjustments) {
      recalculateWorkTime(adjustment.getThoiGianLamViecId());
    }
  }

  @Transactional
  public WorkTimeEntity recalculateWorkTime(Integer workTimeId) {
    WorkTimeEntity workTime = workTimeRepo.findById(workTimeId)
        .orElseThrow(() -> new NotFoundException("Khong tim thay thoi gian lam viec"));
    double tongNgayNghi = adjustmentRepo.sumApprovedLeaveDaysByWorkTimeId(workTimeId);
    double tongNgayTangCa = adjustmentRepo.sumApprovedOvertimeDaysByWorkTimeId(workTimeId);
    workTime.setTongNgayNghiDaDuyet(tongNgayNghi);
    workTime.setTongNgayTangCaDaDuyet(tongNgayTangCa);
    double soNgayCongTinhLuong = Math.max(0d, safe(workTime.getSoNgayCongGoc()) - tongNgayNghi);
    workTime.setSoNgayCongTinhLuong(soNgayCongTinhLuong);
    WorkTimeEntity saved = workTimeRepo.save(workTime);
    payrollRecalculationService.recalculateByWorkTimeId(saved.getId());
    return saved;
  }

  @Transactional
  public WorkTimeEntity initializeAndRecalculate(WorkTimeEntity workTime) {
    workTime.setTongNgayNghiDaDuyet(0d);
    workTime.setTongNgayTangCaDaDuyet(0d);
    workTime.setSoNgayCongTinhLuong(safe(workTime.getSoNgayCongGoc()));
    WorkTimeEntity saved = workTimeRepo.save(workTime);
    return recalculateWorkTime(saved.getId());
  }

  @Transactional
  public void recalculateAll(Integer nhanVienId) {
    List<WorkTimeEntity> workTimes = nhanVienId == null
        ? workTimeRepo.findAll()
        : workTimeRepo.findByNhanVienIdOrderByIdDesc(nhanVienId);
    for (WorkTimeEntity workTime : workTimes) {
      recalculateWorkTime(workTime.getId());
    }
  }

  private List<WorkTimeAdjustmentEntity> buildAdjustments(LeaveRequestEntity request) {
    List<WorkTimeAdjustmentEntity> out = new ArrayList<>();
    LocalDate start = request.getTuNgay().toLocalDate();
    LocalDate end = request.getDenNgay().toLocalDate();
    double sign = resolveAdjustmentSign(request.getLoaiDon());
    YearMonth current = YearMonth.from(start);
    YearMonth last = YearMonth.from(end);
    while (!current.isAfter(last)) {
      LocalDate monthStart = current.atDay(1);
      LocalDate monthEnd = current.atEndOfMonth();
      LocalDate overlapStart = start.isAfter(monthStart) ? start : monthStart;
      LocalDate overlapEnd = end.isBefore(monthEnd) ? end : monthEnd;
      double soNgayDieuChinh = (ChronoUnit.DAYS.between(overlapStart, overlapEnd) + 1) * sign;
      WorkTimeEntity workTime = getOrCreateWorkTime(request.getNhanVienId(), current);

      WorkTimeAdjustmentEntity adjustment = new WorkTimeAdjustmentEntity();
      adjustment.setNhanVienId(request.getNhanVienId());
      adjustment.setThoiGianLamViecId(workTime.getId());
      adjustment.setLeaveRequestId(request.getId());
      adjustment.setThang(current.atDay(1));
      adjustment.setSoNgayDieuChinh(soNgayDieuChinh);
      adjustment.setLoaiNguon(request.getLoaiDon());
      adjustment.setCreatedAt(LocalDateTime.now());
      out.add(adjustment);
      current = current.plusMonths(1);
    }
    return out;
  }

  private WorkTimeEntity getOrCreateWorkTime(Integer nhanVienId, YearMonth month) {
    WorkTimeEntity existing = workTimeRepo.findFirstByNhanVienIdAndThang(nhanVienId, month.atDay(1));
    if (existing != null) {
      return existing;
    }
    try {
      effectiveWorkPhaseService.requireEffectivePhase(nhanVienId, month.atDay(1));
    } catch (ConflictException ex) {
      throw new ConflictException(
          "Khong the tao thoi gian lam viec cho thang " + month.format(MONTH_FORMAT) +
              " vi nhan vien chua co hop dong/qua trinh cong tac hieu luc"
      );
    }
    WorkTimeEntity created = new WorkTimeEntity();
    created.setNhanVienId(nhanVienId);
    created.setThang(month.atDay(1));
    created.setThangNam(month.format(MONTH_FORMAT));
    created.setSoNgayCongGoc(26d);
    created.setTongNgayNghiDaDuyet(0d);
    created.setTongNgayTangCaDaDuyet(0d);
    created.setSoNgayCongTinhLuong(26d);
    return workTimeRepo.save(created);
  }

  private double resolveAdjustmentSign(String requestType) {
    if ("NGHI_PHEP".equalsIgnoreCase(requestType)) {
      return -1d;
    }
    if ("TANG_CA".equalsIgnoreCase(requestType)) {
      return 1d;
    }
    throw new NotFoundException("Loai don khong duoc ho tro cho dieu chinh cong");
  }

  private static double safe(Double value) {
    return value == null ? 0d : value;
  }
}
