package com.qlns.hrmservice.workhistory;

import com.qlns.hrmservice.web.ConflictException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class EffectiveWorkPhaseService {
  private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("MM/yyyy");

  private final JdbcTemplate jdbc;

  public EffectiveWorkPhaseService(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public EffectiveWorkPhase requireEffectivePhase(Integer nhanVienId, LocalDate month) {
    LocalDateTime atStart = month.atStartOfDay();
    LocalDateTime atEnd = YearMonth.from(month).atEndOfMonth().atTime(23, 59, 59);
    EffectiveWorkPhase phase = jdbc.query(
        "select q.ChucVuID, q.PhongBanID, q.TuNgay, q.DenNgay " +
            "from quatrinhcongtac q " +
            "where q.NhanVienID = ? and q.TuNgay <= ? and (q.DenNgay is null or q.DenNgay >= ?) " +
            "order by q.TuNgay desc limit 1",
        ps -> {
          ps.setInt(1, nhanVienId);
          ps.setObject(2, atEnd);
          ps.setObject(3, atStart);
        },
        rs -> rs.next()
            ? new EffectiveWorkPhase(
                rs.getInt("ChucVuID"),
                rs.getInt("PhongBanID"),
                rs.getTimestamp("TuNgay").toLocalDateTime(),
                rs.getTimestamp("DenNgay") == null ? null : rs.getTimestamp("DenNgay").toLocalDateTime()
            )
            : null
    );
    if (phase == null) {
      throw new ConflictException(
          "Nhan vien chua co qua trinh cong tac hieu luc trong thang " + month.format(MONTH_FORMAT)
      );
    }
    return phase;
  }

  public Integer requireEffectivePositionId(Integer nhanVienId, LocalDate month) {
    return requireEffectivePhase(nhanVienId, month).getChucVuId();
  }

  public void requireEffectiveCoverage(Integer nhanVienId, LocalDateTime from, LocalDateTime to) {
    LocalDate current = from.toLocalDate();
    LocalDate last = to.toLocalDate();
    DateTimeFormatter dayFormat = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    while (!current.isAfter(last)) {
      LocalDateTime atStart = current.atStartOfDay();
      LocalDateTime atEnd = current.atTime(23, 59, 59);
      Integer count = jdbc.query(
          "select count(*) from quatrinhcongtac q " +
              "where q.NhanVienID = ? and q.TuNgay <= ? and (q.DenNgay is null or q.DenNgay >= ?)",
          ps -> {
            ps.setInt(1, nhanVienId);
            ps.setObject(2, atEnd);
            ps.setObject(3, atStart);
          },
          rs -> rs.next() ? rs.getInt(1) : 0
      );
      if (count == null || count <= 0) {
        throw new ConflictException(
            "Nhan vien chua co qua trinh cong tac hieu luc vao ngay " + current.format(dayFormat)
        );
      }
      current = current.plusDays(1);
    }
  }

  public static class EffectiveWorkPhase {
    private final Integer chucVuId;
    private final Integer phongBanId;
    private final LocalDateTime tuNgay;
    private final LocalDateTime denNgay;

    public EffectiveWorkPhase(Integer chucVuId, Integer phongBanId, LocalDateTime tuNgay, LocalDateTime denNgay) {
      this.chucVuId = chucVuId;
      this.phongBanId = phongBanId;
      this.tuNgay = tuNgay;
      this.denNgay = denNgay;
    }

    public Integer getChucVuId() {
      return chucVuId;
    }

    public Integer getPhongBanId() {
      return phongBanId;
    }

    public LocalDateTime getTuNgay() {
      return tuNgay;
    }

    public LocalDateTime getDenNgay() {
      return denNgay;
    }
  }
}
