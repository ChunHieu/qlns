package com.qlns.hrmservice.payroll;

import com.qlns.hrmservice.workhistory.EffectiveWorkPhaseService;
import com.qlns.hrmservice.web.NotFoundException;
import java.time.LocalDate;
import java.util.List;
import java.util.ArrayList;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PayrollRecalculationService {
  private final PayrollRepository payrollRepo;
  private final PayrollItemRepository payrollItemRepo;
  private final JdbcTemplate jdbc;
  private final EffectiveWorkPhaseService effectiveWorkPhaseService;

  public PayrollRecalculationService(
      PayrollRepository payrollRepo,
      PayrollItemRepository payrollItemRepo,
      JdbcTemplate jdbc,
      EffectiveWorkPhaseService effectiveWorkPhaseService
  ) {
    this.payrollRepo = payrollRepo;
    this.payrollItemRepo = payrollItemRepo;
    this.jdbc = jdbc;
    this.effectiveWorkPhaseService = effectiveWorkPhaseService;
  }

  @Transactional
  public void recalculateByWorkTimeId(Integer workTimeId) {
    List<PayrollEntity> payrolls = payrollRepo.findByThoiGianLamViecId(workTimeId);
    for (PayrollEntity payroll : payrolls) {
      recalculate(payroll);
    }
  }

  @Transactional
  public void recalculateAll(Integer nhanVienId) {
    List<PayrollEntity> payrolls = nhanVienId == null
        ? payrollRepo.findAll()
        : payrollRepo.findByNhanVienIdOrderByIdDesc(nhanVienId);
    for (PayrollEntity payroll : payrolls) {
      recalculate(payroll);
    }
  }

  @Transactional
  public PayrollEntity recalculate(PayrollEntity payroll) {
    LocalDate workTimeMonth = getWorkTimeMonthOrThrow(payroll.getThoiGianLamViecId());
    Integer effectiveChucVuId = effectiveWorkPhaseService.requireEffectivePositionId(payroll.getNhanVienId(), workTimeMonth);
    payroll.setChucVuId(effectiveChucVuId);

    Integer baseSalary = getIntOrDefault(
        "select LuongCoBan from chucvu where ID = ?",
        effectiveChucVuId,
        0
    );
    Double soNgayCongThuong = getDoubleOrDefault(
        "select SoNgayCongTinhLuong from thoigianlamviec where ID = ?",
        payroll.getThoiGianLamViecId(),
        0d
    );
    Double soNgayTangCa = getDoubleOrDefault(
        "select TongNgayTangCaDaDuyet from thoigianlamviec where ID = ?",
        payroll.getThoiGianLamViecId(),
        0d
    );
    payroll.setLuongCoBanId(resolveLuongCoBanId(baseSalary, payroll.getLuongCoBanId()));

    List<PayrollItemEntity> items = payrollItemRepo.findByLuongIdOrderByIdAsc(payroll.getId());
    List<PayrollItemEntity> refreshedItems = new ArrayList<>();
    int allowanceTotal = 0;
    int rewardTotal = 0;
    int deductionTotal = 0;
    List<String> allowanceNames = new ArrayList<>();
    List<String> rewardNames = new ArrayList<>();
    List<String> deductionNames = new ArrayList<>();
    Integer firstAllowanceId = 0;
    Integer firstRewardId = 0;
    Integer firstDeductionId = 0;

    for (PayrollItemEntity item : items) {
      RefreshedItem refreshed = refreshItem(item);
      item.setTenMuc(refreshed.name);
      item.setSoTien(refreshed.amount);
      refreshedItems.add(item);
      if ("PHU_CAP".equals(item.getLoai())) {
        if (firstAllowanceId == 0) firstAllowanceId = safeInt(item.getRefId());
        allowanceNames.add(refreshed.name);
        allowanceTotal += refreshed.amount;
      } else if ("KHEN_THUONG".equals(item.getLoai())) {
        if (firstRewardId == 0) firstRewardId = safeInt(item.getRefId());
        rewardNames.add(refreshed.name);
        rewardTotal += refreshed.amount;
      } else if ("KHOAN_TRU".equals(item.getLoai())) {
        if (firstDeductionId == 0) firstDeductionId = safeInt(item.getRefId());
        deductionNames.add(refreshed.name);
        deductionTotal += refreshed.amount;
      }
    }
    payrollItemRepo.saveAll(refreshedItems);

    float luongNgay = baseSalary / 26f;
    float luongCongThuong = luongNgay * safeDouble(soNgayCongThuong).floatValue();
    float luongTangCa = luongNgay * safeDouble(soNgayTangCa).floatValue() * 2f;
    float total = Math.round(luongCongThuong + luongTangCa) + allowanceTotal + rewardTotal - deductionTotal;
    payroll.setPhuCapId(firstAllowanceId);
    payroll.setKhenThuongId(firstRewardId);
    payroll.setKhoanTruId(firstDeductionId);
    payroll.setTenPhuCapId(joinNames(allowanceNames));
    payroll.setLyDoKhenThuongId(joinNames(rewardNames));
    payroll.setTenKhoanTruId(joinNames(deductionNames));
    payroll.setTongThuNhap(total);
    return payrollRepo.save(payroll);
  }

  private RefreshedItem refreshItem(PayrollItemEntity item) {
    if ("PHU_CAP".equals(item.getLoai())) {
      return getLookupValue(
          "select TenPhuCap as TenMuc, SoTienPhuCap as SoTien from phucap where ID = ?",
          item.getRefId(),
          item.getTenMuc(),
          safeInt(item.getSoTien())
      );
    }
    if ("KHEN_THUONG".equals(item.getLoai())) {
      return getLookupValue(
          "select LyDoKhenThuong as TenMuc, SoTienKhenThuong as SoTien from khenthuong where ID = ?",
          item.getRefId(),
          item.getTenMuc(),
          safeInt(item.getSoTien())
      );
    }
    if ("KHOAN_TRU".equals(item.getLoai())) {
      return getLookupValue(
          "select TenKhoanTru as TenMuc, SoTien as SoTien from khoantru where ID = ?",
          item.getRefId(),
          item.getTenMuc(),
          safeInt(item.getSoTien())
      );
    }
    return new RefreshedItem(item.getTenMuc(), safeInt(item.getSoTien()));
  }

  private RefreshedItem getLookupValue(String sql, Integer id, String fallbackName, int fallbackAmount) {
    RefreshedItem value = jdbc.query(
        sql,
        ps -> ps.setInt(1, id),
        rs -> rs.next() ? new RefreshedItem(rs.getString("TenMuc"), rs.getInt("SoTien")) : null
    );
    return value == null ? new RefreshedItem(fallbackName, fallbackAmount) : value;
  }

  private static String joinNames(List<String> names) {
    return names.stream()
        .filter(x -> x != null && !x.isBlank())
        .collect(Collectors.joining(", "));
  }

  private Integer getIntOrDefault(String sql, Integer id, Integer defaultValue) {
    Integer value = jdbc.query(sql, ps -> ps.setInt(1, id), rs -> rs.next() ? rs.getInt(1) : null);
    return value == null ? defaultValue : value;
  }

  private Double getDoubleOrDefault(String sql, Integer id, Double defaultValue) {
    Double value = jdbc.query(sql, ps -> ps.setInt(1, id), rs -> rs.next() ? rs.getDouble(1) : null);
    return value == null ? defaultValue : value;
  }

  private static Double safeDouble(Double value) {
    return value == null ? 0d : value;
  }

  private LocalDate getWorkTimeMonthOrThrow(Integer workTimeId) {
    LocalDate month = jdbc.query(
        "select Thang from thoigianlamviec where ID = ?",
        ps -> ps.setInt(1, workTimeId),
        rs -> rs.next() ? rs.getDate(1).toLocalDate() : null
    );
    if (month == null) {
      throw new NotFoundException("Khong tim thay du lieu thoi gian lam viec");
    }
    return month;
  }

  private Integer resolveLuongCoBanId(Integer baseSalary, Integer currentLuongCoBanId) {
    Integer byAmount = jdbc.query(
        "select ID from luongcoban where SoTien = ? order by ID asc limit 1",
        ps -> ps.setInt(1, baseSalary == null ? 0 : baseSalary),
        rs -> rs.next() ? rs.getInt(1) : null
    );
    if (byAmount != null) {
      return byAmount;
    }
    if (currentLuongCoBanId != null && currentLuongCoBanId > 0) {
      return currentLuongCoBanId;
    }
    Integer fallback = jdbc.query(
        "select ID from luongcoban order by ID asc limit 1",
        rs -> rs.next() ? rs.getInt(1) : null
    );
    if (fallback == null) {
      throw new NotFoundException("Khong tim thay du lieu luong co ban");
    }
    return fallback;
  }

  private static int safeInt(Integer value) {
    return value == null ? 0 : value;
  }

  private static class RefreshedItem {
    final String name;
    final int amount;

    RefreshedItem(String name, int amount) {
      this.name = name;
      this.amount = amount;
    }
  }
}
