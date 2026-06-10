package com.qlns.hrmservice.self;

import com.qlns.hrmservice.businesstrip.BusinessTripController;
import com.qlns.hrmservice.businesstrip.BusinessTripRepository;
import com.qlns.hrmservice.employee.EmployeeController;
import com.qlns.hrmservice.employee.EmployeeRepository;
import com.qlns.hrmservice.leaverequest.LeaveRequestController;
import com.qlns.hrmservice.leaverequest.LeaveRequestRepository;
import com.qlns.hrmservice.payroll.PayrollController;
import com.qlns.hrmservice.payroll.PayrollItemEntity;
import com.qlns.hrmservice.payroll.PayrollItemRepository;
import com.qlns.hrmservice.payroll.PayrollRepository;
import com.qlns.hrmservice.web.NotFoundException;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/self")
public class SelfServiceController {
  private final EmployeeRepository employeeRepo;
  private final PayrollRepository payrollRepo;
  private final PayrollItemRepository payrollItemRepo;
  private final LeaveRequestRepository leaveRequestRepo;
  private final LeaveRequestController leaveRequestController;
  private final BusinessTripRepository tripRepo;

  public SelfServiceController(
      EmployeeRepository employeeRepo,
      PayrollRepository payrollRepo,
      PayrollItemRepository payrollItemRepo,
      LeaveRequestRepository leaveRequestRepo,
      LeaveRequestController leaveRequestController,
      BusinessTripRepository tripRepo
  ) {
    this.employeeRepo = employeeRepo;
    this.payrollRepo = payrollRepo;
    this.payrollItemRepo = payrollItemRepo;
    this.leaveRequestRepo = leaveRequestRepo;
    this.leaveRequestController = leaveRequestController;
    this.tripRepo = tripRepo;
  }

  @GetMapping("/employee")
  public EmployeeController.EmployeeDto myEmployee(
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader
  ) {
    Integer nhanVienId = parseNhanVienId(nhanVienIdHeader);
    return employeeRepo.findById(nhanVienId)
        .map(EmployeeController.EmployeeDto::fromEntity)
        .orElseThrow(() -> new NotFoundException("Không tìm thấy hồ sơ nhân viên"));
  }

  @GetMapping("/payroll")
  public Page<PayrollController.PayrollDto> myPayroll(
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader,
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    Integer nhanVienId = parseNhanVienId(nhanVienIdHeader);
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(
        page,
        safeSize,
        Sort.by(Sort.Direction.DESC, "ngayThanhToan").and(Sort.by(Sort.Direction.DESC, "id"))
    );
    var payrollPage = payrollRepo.search(keyword, nhanVienId, null, null, null, pageable);
    Map<Integer, List<PayrollItemEntity>> itemsByPayrollId = payrollItemRepo
        .findByLuongIdInOrderByLuongIdAscIdAsc(
            payrollPage.getContent().stream().map(p -> p.getId()).collect(Collectors.toList())
        )
        .stream()
        .collect(Collectors.groupingBy(PayrollItemEntity::getLuongId, Collectors.toList()));
    return payrollPage.map(p -> PayrollController.PayrollDto.fromEntity(
        p,
        itemsByPayrollId.getOrDefault(p.getId(), List.of())
    ));
  }

  @GetMapping("/business-trips")
  public Page<BusinessTripController.BusinessTripDto> myBusinessTrips(
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader,
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "status", required = false) Boolean status,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    Integer nhanVienId = parseNhanVienId(nhanVienIdHeader);
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(page, safeSize, Sort.by(Sort.Direction.DESC, "id"));
    return tripRepo.search(keyword, nhanVienId, status, pageable)
        .map(BusinessTripController.BusinessTripDto::fromEntity);
  }

  @GetMapping("/leave-requests")
  public Page<LeaveRequestController.LeaveRequestDto> myLeaveRequests(
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader,
      @RequestParam(value = "keyword", required = false) String keyword,
      @RequestParam(value = "status", required = false) String status,
      @RequestParam(value = "page", required = false, defaultValue = "0") int page,
      @RequestParam(value = "size", required = false, defaultValue = "20") int size
  ) {
    Integer nhanVienId = parseNhanVienId(nhanVienIdHeader);
    int safeSize = Math.min(Math.max(size, 1), 100);
    PageRequest pageable = PageRequest.of(
        page,
        safeSize,
        Sort.by(Sort.Direction.DESC, "updatedAt").and(Sort.by(Sort.Direction.DESC, "id"))
    );
    return leaveRequestRepo.search(
        keyword == null || keyword.trim().isEmpty() ? null : keyword.trim(),
        nhanVienId,
        status == null || status.trim().isEmpty() ? null : status.trim(),
        null,
        pageable
    ).map(LeaveRequestController.LeaveRequestDto::fromEntity);
  }

  @PostMapping("/leave-requests")
  public LeaveRequestController.LeaveRequestDto createLeaveRequest(
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader,
      @RequestBody LeaveRequestController.CreateLeaveRequest req
  ) {
    Integer nhanVienId = parseNhanVienId(nhanVienIdHeader);
    return leaveRequestController.createSelf(nhanVienId, req);
  }

  @PutMapping("/leave-requests/{id}/cancel")
  public LeaveRequestController.LeaveRequestDto cancelLeaveRequest(
      @RequestHeader(value = "X-NhanVien-Id", required = false) String nhanVienIdHeader,
      @PathVariable("id") Integer id
  ) {
    Integer nhanVienId = parseNhanVienId(nhanVienIdHeader);
    return leaveRequestController.cancelSelf(nhanVienId, id);
  }

  private static Integer parseNhanVienId(String header) {
    if (header == null || header.isBlank()) {
      throw new NotFoundException("Thiếu thông tin nhân viên (X-NhanVien-Id)");
    }
    try {
      return Integer.valueOf(header.trim());
    } catch (NumberFormatException e) {
      throw new NotFoundException("Mã nhân viên không hợp lệ");
    }
  }
}
