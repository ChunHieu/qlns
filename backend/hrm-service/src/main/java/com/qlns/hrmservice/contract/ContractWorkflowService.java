package com.qlns.hrmservice.contract;

import com.qlns.hrmservice.employee.EmployeeEntity;
import com.qlns.hrmservice.employee.EmployeeRepository;
import com.qlns.hrmservice.web.NotFoundException;
import com.qlns.hrmservice.workhistory.WorkHistoryEntity;
import com.qlns.hrmservice.workhistory.WorkHistoryRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ContractWorkflowService {
  private static final LocalDateTime MAX_DATE = LocalDateTime.of(9999, 12, 31, 23, 59, 59);

  private final ContractRepository contractRepo;
  private final EmployeeRepository employeeRepo;
  private final WorkHistoryRepository workHistoryRepo;

  public ContractWorkflowService(
      ContractRepository contractRepo,
      EmployeeRepository employeeRepo,
      WorkHistoryRepository workHistoryRepo
  ) {
    this.contractRepo = contractRepo;
    this.employeeRepo = employeeRepo;
    this.workHistoryRepo = workHistoryRepo;
  }

  @Transactional
  public void syncAfterContractSaved(ContractEntity contract, Integer actorUserId) {
    if ("COMPLETED".equalsIgnoreCase(contract.getTrangThai())) {
      activateCompletedContract(contract, actorUserId);
    }
    recomputeEmployeeState(contract.getNhanVienId(), actorUserId);
  }

  @Transactional
  public WorkflowReconcileResult reconcileAllEmployees(Integer actorUserId) {
    List<EmployeeEntity> employees = employeeRepo.findAll(Sort.by(Sort.Direction.ASC, "id"));
    int reconciledEmployees = 0;
    int signedContracts = 0;
    int inferredContracts = 0;
    List<Integer> touchedEmployeeIds = new ArrayList<>();

    for (EmployeeEntity employee : employees) {
      List<ContractEntity> contracts = contractRepo.findByNhanVienIdOrderByNgayKyAsc(employee.getId());
      boolean touched = false;
      for (ContractEntity contract : contracts) {
        if (inferLegacyStatusIfNeeded(contract, actorUserId)) {
          inferredContracts += 1;
        }
      }
      for (ContractEntity contract : contracts) {
        if (!"COMPLETED".equalsIgnoreCase(contract.getTrangThai()) || contract.getNgayKy() == null) {
          continue;
        }
        activateCompletedContract(contract, actorUserId);
        signedContracts += 1;
        touched = true;
      }
      recomputeEmployeeState(employee.getId(), actorUserId);
      reconciledEmployees += 1;
      if (touched) {
        touchedEmployeeIds.add(employee.getId());
      }
    }

    return new WorkflowReconcileResult(reconciledEmployees, signedContracts, touchedEmployeeIds.size(), inferredContracts);
  }

  @Transactional(readOnly = true)
  public ContractWorkflowOverview getWorkflowOverview(int expiringWithinDays, int limit) {
    LocalDateTime now = LocalDateTime.now();
    LocalDateTime expiringThreshold = now.plusDays(Math.max(expiringWithinDays, 1));
    int safeLimit = Math.max(limit, 1);

    List<ContractEntity> allContracts = contractRepo.findAll(Sort.by(Sort.Direction.DESC, "updatedAt"));
    List<EmployeeEntity> employeesWithoutContract = employeeRepo.findEmployeesWithoutContracts();

    List<ContractAlertItem> waitingEmployeeSign = allContracts.stream()
        .filter(contract -> "SENT_TO_EMPLOYEE".equalsIgnoreCase(contract.getTrangThai()))
        .sorted(Comparator.comparing(ContractEntity::getNgayGui, Comparator.nullsLast(Comparator.naturalOrder())))
        .limit(safeLimit)
        .map(this::toAlertItem)
        .collect(Collectors.toList());

    List<ContractAlertItem> expiringSoon = allContracts.stream()
        .filter(contract -> "COMPLETED".equalsIgnoreCase(contract.getTrangThai()))
        .filter(contract -> !contract.getNgayKetThuc().isBefore(now) && !contract.getNgayKetThuc().isAfter(expiringThreshold))
        .sorted(Comparator.comparing(ContractEntity::getNgayKetThuc))
        .limit(safeLimit)
        .map(this::toAlertItem)
        .collect(Collectors.toList());

    List<ContractAlertItem> completedMissingWorkHistory = allContracts.stream()
        .filter(contract -> "COMPLETED".equalsIgnoreCase(contract.getTrangThai()))
        .filter(contract -> workHistoryRepo.findByHopDongId(contract.getId()).isEmpty())
        .sorted(Comparator.comparing(ContractEntity::getNgayVaoLam, Comparator.nullsLast(Comparator.reverseOrder())))
        .limit(safeLimit)
        .map(this::toAlertItem)
        .collect(Collectors.toList());

    List<EmployeeAlertItem> noContractItems = employeesWithoutContract.stream()
        .limit(safeLimit)
        .map(employee -> new EmployeeAlertItem(
            employee.getId(),
            employee.getMaNv(),
            employee.getTenNv(),
            employee.getTrangThai()
        ))
        .collect(Collectors.toList());

    long waitingEmployeeSignCount = allContracts.stream()
        .filter(contract -> "SENT_TO_EMPLOYEE".equalsIgnoreCase(contract.getTrangThai()))
        .count();
    long expiringSoonCount = allContracts.stream()
        .filter(contract -> "COMPLETED".equalsIgnoreCase(contract.getTrangThai()))
        .filter(contract -> !contract.getNgayKetThuc().isBefore(now) && !contract.getNgayKetThuc().isAfter(expiringThreshold))
        .count();
    long completedMissingWorkHistoryCount = allContracts.stream()
        .filter(contract -> "COMPLETED".equalsIgnoreCase(contract.getTrangThai()))
        .filter(contract -> workHistoryRepo.findByHopDongId(contract.getId()).isEmpty())
        .count();

    return new ContractWorkflowOverview(
        expiringWithinDays,
        allContracts.size(),
        waitingEmployeeSignCount,
        expiringSoonCount,
        employeesWithoutContract.size(),
        completedMissingWorkHistoryCount,
        waitingEmployeeSign,
        expiringSoon,
        noContractItems,
        completedMissingWorkHistory
    );
  }

  @Transactional(readOnly = true)
  public ContractSuggestion getSuggestionForEmployee(Integer employeeId) {
    EmployeeEntity employee = employeeRepo.findById(employeeId)
        .orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    List<ContractEntity> contracts = contractRepo.findByNhanVienIdOrderByNgayVaoLamDesc(employeeId);
    ContractEntity latestContract = contracts.isEmpty() ? null : contracts.get(0);
    boolean hasPreviousContract = latestContract != null;

    LocalDate today = LocalDate.now();
    LocalDate suggestedSignDate = today;
    LocalDate suggestedStartDate = hasPreviousContract
        ? latestContract.getNgayVaoLam().toLocalDate().plusMonths(1).withDayOfMonth(1)
        : today;
    int suggestedTermMonths = hasPreviousContract ? inferTermMonths(latestContract) : 12;
    LocalDate suggestedEndDate = suggestedStartDate.plusMonths(suggestedTermMonths).minusDays(1);

    Integer suggestedPhongBanId = hasPreviousContract ? latestContract.getPhongBanId() : employee.getPhongBanId();
    Integer suggestedChucVuId = hasPreviousContract ? latestContract.getChucVuId() : employee.getChucVuId();
    String suggestedDiaDiemLamViec = hasPreviousContract
        ? defaultText(latestContract.getDiaDiemLamViec(), employee.getDiaChi())
        : employee.getDiaChi();
    String suggestedMoTa = hasPreviousContract
        ? buildRenewalDescription(employee, latestContract)
        : "Hop dong lao dong dau tien cua nhan vien " + employee.getTenNv() + ".";

    List<String> hints = new ArrayList<>();
    if (hasPreviousContract) {
      hints.add("Nhan vien da co hop dong gan nhat " + latestContract.getMaHopDong() + ".");
      hints.add("Ngay vao lam duoc goi y tu ngay dau thang ke tiep de dong bo cong va luong.");
      if ("SENT_TO_EMPLOYEE".equalsIgnoreCase(latestContract.getTrangThai())) {
        hints.add("Hop dong gan nhat van dang cho nhan vien ky. Nen kiem tra truoc khi tao hop dong moi.");
      }
      if ("COMPLETED".equalsIgnoreCase(latestContract.getTrangThai()) && latestContract.getNgayKetThuc().toLocalDate().isBefore(today.plusDays(30))) {
        hints.add("Hop dong gan nhat sap het han trong vong 30 ngay.");
      }
    } else {
      hints.add("Day la hop dong dau tien cua nhan vien nay.");
      hints.add("Ngay vao lam duoc giu theo ngay thuc te ban chon.");
    }

    return new ContractSuggestion(
        employee.getId(),
        employee.getMaNv(),
        employee.getTenNv(),
        hasPreviousContract ? "REPLACEMENT" : "FIRST_CONTRACT",
        hasPreviousContract,
        latestContract == null ? null : toAlertItem(latestContract),
        suggestedSignDate.atStartOfDay(),
        suggestedStartDate.atStartOfDay(),
        suggestedEndDate.atStartOfDay(),
        suggestedTermMonths,
        suggestedPhongBanId,
        suggestedChucVuId,
        suggestedDiaDiemLamViec,
        suggestedMoTa,
        hints
    );
  }

  private boolean inferLegacyStatusIfNeeded(ContractEntity contract, Integer actorUserId) {
    String currentStatus = contract.getTrangThai() == null ? "" : contract.getTrangThai().trim().toUpperCase();
    if (!"DRAFT".equals(currentStatus)) {
      return false;
    }
    if (contract.getCreatedByUserId() != null) {
      return false;
    }
    if (contract.getNgayKy() == null || contract.getNgayVaoLam() == null || contract.getNgayKetThuc() == null) {
      return false;
    }

    LocalDateTime now = LocalDateTime.now();
    String inferredStatus = contract.getNgayKetThuc().isBefore(now) ? "EXPIRED" : "COMPLETED";
    contract.setTrangThai(inferredStatus);
    if (contract.getNgayGui() == null) {
      contract.setNgayGui(contract.getNgayKy());
    }
    contract.setUpdatedByUserId(actorUserId);
    contract.setUpdatedAt(now);
    contractRepo.save(contract);
    return true;
  }

  private void activateCompletedContract(ContractEntity contract, Integer actorUserId) {
    LocalDateTime effectiveStart = contract.getNgayVaoLam();
    LocalDateTime previousEnd = effectiveStart.minusSeconds(1);
    LocalDateTime now = LocalDateTime.now();

    List<ContractEntity> contracts = contractRepo.findByNhanVienIdOrderByNgayVaoLamDesc(contract.getNhanVienId());
    for (ContractEntity candidate : contracts) {
      if (candidate.getId().equals(contract.getId())) {
        continue;
      }
      if ("TERMINATED".equalsIgnoreCase(candidate.getTrangThai())) {
        continue;
      }
      if (!candidate.getNgayVaoLam().isBefore(effectiveStart)) {
        continue;
      }
      if (!candidate.getNgayKetThuc().isAfter(previousEnd)) {
        continue;
      }
      candidate.setNgayKetThuc(previousEnd);
      candidate.setTrangThai("TERMINATED");
      candidate.setUpdatedByUserId(actorUserId);
      candidate.setUpdatedAt(now);
      contractRepo.save(candidate);
    }

    syncSignedContractWorkHistory(contract);
  }

  private void syncSignedContractWorkHistory(ContractEntity contract) {
    LocalDateTime start = contract.getNgayVaoLam();
    LocalDateTime end = contract.getNgayKetThuc();
    List<WorkHistoryEntity> overlaps = workHistoryRepo.findOverlappedForEmployeeExcludingContract(
        contract.getNhanVienId(),
        contract.getId(),
        start,
        end,
        MAX_DATE
    );
    for (WorkHistoryEntity overlap : overlaps) {
      if (overlap.getTuNgay().isBefore(start)) {
        overlap.setDenNgay(start.minusSeconds(1));
        workHistoryRepo.save(overlap);
      } else {
        workHistoryRepo.delete(overlap);
      }
    }

    WorkHistoryEntity row = workHistoryRepo.findByHopDongId(contract.getId()).orElseGet(WorkHistoryEntity::new);
    row.setHopDongId(contract.getId());
    row.setNhanVienId(contract.getNhanVienId());
    row.setTuNgay(start);
    row.setDenNgay(end);
    row.setChucVuId(contract.getChucVuId());
    row.setPhongBanId(contract.getPhongBanId());
    row.setDiaDiem(defaultText(contract.getDiaDiemLamViec(), "Theo hop dong " + contract.getMaHopDong()));
    row.setMoTa(buildWorkHistoryNote(contract));
    workHistoryRepo.save(row);
  }

  private void recomputeEmployeeState(Integer employeeId, Integer actorUserId) {
    EmployeeEntity employee = employeeRepo.findById(employeeId)
        .orElseThrow(() -> new NotFoundException("Khong tim thay nhan vien"));
    List<ContractEntity> contracts = contractRepo.findByNhanVienIdOrderByNgayKyDesc(employeeId);
    LocalDateTime now = LocalDateTime.now();

    ContractEntity activeSigned = contracts.stream()
        .filter(c ->
            "COMPLETED".equalsIgnoreCase(c.getTrangThai())
                && !c.getNgayVaoLam().isAfter(now)
                && !c.getNgayKetThuc().isBefore(now))
        .findFirst()
        .orElse(null);

    if (activeSigned != null) {
      employee.setTrangThai("ACTIVE");
      employee.setPhongBanId(activeSigned.getPhongBanId());
      employee.setChucVuId(activeSigned.getChucVuId());
    } else if (contracts.stream().anyMatch(c ->
        "SENT_TO_EMPLOYEE".equalsIgnoreCase(c.getTrangThai())
            || "COMPANY_SIGNED".equalsIgnoreCase(c.getTrangThai()))) {
      employee.setTrangThai("CONTRACT_SENT");
    } else if (contracts.stream().anyMatch(c -> "DRAFT".equalsIgnoreCase(c.getTrangThai()))) {
      employee.setTrangThai("PENDING_CONTRACT");
    } else if (contracts.isEmpty()) {
      employee.setTrangThai("PENDING_CONTRACT");
    } else {
      employee.setTrangThai("INACTIVE");
    }

    employee.setUpdatedByUserId(actorUserId);
    employee.setUpdatedAt(now);
    employeeRepo.save(employee);
  }

  private String buildWorkHistoryNote(ContractEntity contract) {
    StringBuilder note = new StringBuilder("Tu dong dong bo tu hop dong ").append(contract.getMaHopDong());
    if (contract.getMoTa() != null && !contract.getMoTa().isBlank()) {
      note.append(". ").append(contract.getMoTa().trim());
    }
    return note.toString();
  }

  private String buildRenewalDescription(EmployeeEntity employee, ContractEntity latestContract) {
    String base = "Hop dong tiep noi/bo sung duoc goi y tu hop dong gan nhat " + latestContract.getMaHopDong()
        + " cua nhan vien " + employee.getTenNv() + ".";
    if (latestContract.getMoTa() == null || latestContract.getMoTa().isBlank()) {
      return base;
    }
    return base + " Noi dung truoc: " + latestContract.getMoTa().trim();
  }

  private int inferTermMonths(ContractEntity contract) {
    LocalDate start = contract.getNgayVaoLam().toLocalDate();
    LocalDate endInclusive = contract.getNgayKetThuc().toLocalDate().plusDays(1);
    int months = (endInclusive.getYear() - start.getYear()) * 12 + (endInclusive.getMonthValue() - start.getMonthValue());
    if (months == 6 || months == 12 || months == 24) {
      return months;
    }
    if (months <= 0) {
      return 12;
    }
    return months;
  }

  private ContractAlertItem toAlertItem(ContractEntity contract) {
    EmployeeEntity employee = employeeRepo.findById(contract.getNhanVienId()).orElse(null);
    return new ContractAlertItem(
        contract.getId(),
        contract.getMaHopDong(),
        contract.getNhanVienId(),
        employee == null ? null : employee.getMaNv(),
        employee == null ? ("ID: " + contract.getNhanVienId()) : employee.getTenNv(),
        contract.getTrangThai(),
        contract.getNgayKy(),
        contract.getNgayVaoLam(),
        contract.getNgayKetThuc(),
        contract.getNgayGui(),
        contract.getPhongBanId(),
        contract.getChucVuId()
    );
  }

  private String defaultText(String value, String fallback) {
    return value == null || value.isBlank() ? fallback : value.trim();
  }

  public static class WorkflowReconcileResult {
    private final int reconciledEmployees;
    private final int signedContracts;
    private final int employeesWithSignedContracts;
    private final int inferredContracts;

    public WorkflowReconcileResult(int reconciledEmployees, int signedContracts, int employeesWithSignedContracts, int inferredContracts) {
      this.reconciledEmployees = reconciledEmployees;
      this.signedContracts = signedContracts;
      this.employeesWithSignedContracts = employeesWithSignedContracts;
      this.inferredContracts = inferredContracts;
    }

    public int getReconciledEmployees() {
      return reconciledEmployees;
    }

    public int getSignedContracts() {
      return signedContracts;
    }

    public int getEmployeesWithSignedContracts() {
      return employeesWithSignedContracts;
    }

    public int getInferredContracts() {
      return inferredContracts;
    }
  }

  public static class ContractWorkflowOverview {
    private final int expiringWithinDays;
    private final int totalContracts;
    private final long waitingEmployeeSignCount;
    private final long expiringSoonCount;
    private final int employeesWithoutContractCount;
    private final long completedMissingWorkHistoryCount;
    private final List<ContractAlertItem> waitingEmployeeSignContracts;
    private final List<ContractAlertItem> expiringSoonContracts;
    private final List<EmployeeAlertItem> employeesWithoutContracts;
    private final List<ContractAlertItem> completedMissingWorkHistoryContracts;

    public ContractWorkflowOverview(
        int expiringWithinDays,
        int totalContracts,
        long waitingEmployeeSignCount,
        long expiringSoonCount,
        int employeesWithoutContractCount,
        long completedMissingWorkHistoryCount,
        List<ContractAlertItem> waitingEmployeeSignContracts,
        List<ContractAlertItem> expiringSoonContracts,
        List<EmployeeAlertItem> employeesWithoutContracts,
        List<ContractAlertItem> completedMissingWorkHistoryContracts
    ) {
      this.expiringWithinDays = expiringWithinDays;
      this.totalContracts = totalContracts;
      this.waitingEmployeeSignCount = waitingEmployeeSignCount;
      this.expiringSoonCount = expiringSoonCount;
      this.employeesWithoutContractCount = employeesWithoutContractCount;
      this.completedMissingWorkHistoryCount = completedMissingWorkHistoryCount;
      this.waitingEmployeeSignContracts = waitingEmployeeSignContracts;
      this.expiringSoonContracts = expiringSoonContracts;
      this.employeesWithoutContracts = employeesWithoutContracts;
      this.completedMissingWorkHistoryContracts = completedMissingWorkHistoryContracts;
    }

    public int getExpiringWithinDays() { return expiringWithinDays; }
    public int getTotalContracts() { return totalContracts; }
    public long getWaitingEmployeeSignCount() { return waitingEmployeeSignCount; }
    public long getExpiringSoonCount() { return expiringSoonCount; }
    public int getEmployeesWithoutContractCount() { return employeesWithoutContractCount; }
    public long getCompletedMissingWorkHistoryCount() { return completedMissingWorkHistoryCount; }
    public List<ContractAlertItem> getWaitingEmployeeSignContracts() { return waitingEmployeeSignContracts; }
    public List<ContractAlertItem> getExpiringSoonContracts() { return expiringSoonContracts; }
    public List<EmployeeAlertItem> getEmployeesWithoutContracts() { return employeesWithoutContracts; }
    public List<ContractAlertItem> getCompletedMissingWorkHistoryContracts() { return completedMissingWorkHistoryContracts; }
  }

  public static class ContractSuggestion {
    private final Integer employeeId;
    private final String employeeCode;
    private final String employeeName;
    private final String recommendedAction;
    private final boolean hasPreviousContract;
    private final ContractAlertItem latestContract;
    private final LocalDateTime suggestedNgayKy;
    private final LocalDateTime suggestedNgayVaoLam;
    private final LocalDateTime suggestedNgayKetThuc;
    private final int suggestedTermMonths;
    private final Integer suggestedPhongBanId;
    private final Integer suggestedChucVuId;
    private final String suggestedDiaDiemLamViec;
    private final String suggestedMoTa;
    private final List<String> hints;

    public ContractSuggestion(
        Integer employeeId,
        String employeeCode,
        String employeeName,
        String recommendedAction,
        boolean hasPreviousContract,
        ContractAlertItem latestContract,
        LocalDateTime suggestedNgayKy,
        LocalDateTime suggestedNgayVaoLam,
        LocalDateTime suggestedNgayKetThuc,
        int suggestedTermMonths,
        Integer suggestedPhongBanId,
        Integer suggestedChucVuId,
        String suggestedDiaDiemLamViec,
        String suggestedMoTa,
        List<String> hints
    ) {
      this.employeeId = employeeId;
      this.employeeCode = employeeCode;
      this.employeeName = employeeName;
      this.recommendedAction = recommendedAction;
      this.hasPreviousContract = hasPreviousContract;
      this.latestContract = latestContract;
      this.suggestedNgayKy = suggestedNgayKy;
      this.suggestedNgayVaoLam = suggestedNgayVaoLam;
      this.suggestedNgayKetThuc = suggestedNgayKetThuc;
      this.suggestedTermMonths = suggestedTermMonths;
      this.suggestedPhongBanId = suggestedPhongBanId;
      this.suggestedChucVuId = suggestedChucVuId;
      this.suggestedDiaDiemLamViec = suggestedDiaDiemLamViec;
      this.suggestedMoTa = suggestedMoTa;
      this.hints = hints;
    }

    public Integer getEmployeeId() { return employeeId; }
    public String getEmployeeCode() { return employeeCode; }
    public String getEmployeeName() { return employeeName; }
    public String getRecommendedAction() { return recommendedAction; }
    public boolean isHasPreviousContract() { return hasPreviousContract; }
    public ContractAlertItem getLatestContract() { return latestContract; }
    public LocalDateTime getSuggestedNgayKy() { return suggestedNgayKy; }
    public LocalDateTime getSuggestedNgayVaoLam() { return suggestedNgayVaoLam; }
    public LocalDateTime getSuggestedNgayKetThuc() { return suggestedNgayKetThuc; }
    public int getSuggestedTermMonths() { return suggestedTermMonths; }
    public Integer getSuggestedPhongBanId() { return suggestedPhongBanId; }
    public Integer getSuggestedChucVuId() { return suggestedChucVuId; }
    public String getSuggestedDiaDiemLamViec() { return suggestedDiaDiemLamViec; }
    public String getSuggestedMoTa() { return suggestedMoTa; }
    public List<String> getHints() { return hints; }
  }

  public static class ContractAlertItem {
    private final Integer contractId;
    private final String contractCode;
    private final Integer employeeId;
    private final String employeeCode;
    private final String employeeName;
    private final String status;
    private final LocalDateTime ngayKy;
    private final LocalDateTime ngayVaoLam;
    private final LocalDateTime ngayKetThuc;
    private final LocalDateTime ngayGui;
    private final Integer phongBanId;
    private final Integer chucVuId;

    public ContractAlertItem(
        Integer contractId,
        String contractCode,
        Integer employeeId,
        String employeeCode,
        String employeeName,
        String status,
        LocalDateTime ngayKy,
        LocalDateTime ngayVaoLam,
        LocalDateTime ngayKetThuc,
        LocalDateTime ngayGui,
        Integer phongBanId,
        Integer chucVuId
    ) {
      this.contractId = contractId;
      this.contractCode = contractCode;
      this.employeeId = employeeId;
      this.employeeCode = employeeCode;
      this.employeeName = employeeName;
      this.status = status;
      this.ngayKy = ngayKy;
      this.ngayVaoLam = ngayVaoLam;
      this.ngayKetThuc = ngayKetThuc;
      this.ngayGui = ngayGui;
      this.phongBanId = phongBanId;
      this.chucVuId = chucVuId;
    }

    public Integer getContractId() { return contractId; }
    public String getContractCode() { return contractCode; }
    public Integer getEmployeeId() { return employeeId; }
    public String getEmployeeCode() { return employeeCode; }
    public String getEmployeeName() { return employeeName; }
    public String getStatus() { return status; }
    public LocalDateTime getNgayKy() { return ngayKy; }
    public LocalDateTime getNgayVaoLam() { return ngayVaoLam; }
    public LocalDateTime getNgayKetThuc() { return ngayKetThuc; }
    public LocalDateTime getNgayGui() { return ngayGui; }
    public Integer getPhongBanId() { return phongBanId; }
    public Integer getChucVuId() { return chucVuId; }
  }

  public static class EmployeeAlertItem {
    private final Integer employeeId;
    private final String employeeCode;
    private final String employeeName;
    private final String employeeStatus;

    public EmployeeAlertItem(Integer employeeId, String employeeCode, String employeeName, String employeeStatus) {
      this.employeeId = employeeId;
      this.employeeCode = employeeCode;
      this.employeeName = employeeName;
      this.employeeStatus = employeeStatus;
    }

    public Integer getEmployeeId() { return employeeId; }
    public String getEmployeeCode() { return employeeCode; }
    public String getEmployeeName() { return employeeName; }
    public String getEmployeeStatus() { return employeeStatus; }
  }
}
