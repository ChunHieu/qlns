package com.qlns.hrmservice.security;

import com.qlns.hrmservice.web.ForbiddenException;
import com.qlns.hrmservice.web.NotFoundException;

public final class HrmAccess {
  private HrmAccess() {
  }

  public static boolean isSelfOnly(String role) {
    if (role == null) return true;
    String r = role.trim().toUpperCase();
    if (r.isBlank()) return true;
    return r.equals("0") || r.equals("USER") || r.equals("EMPLOYEE");
  }

  public static Integer employeeIdOrThrow(String header) {
    if (header == null || header.isBlank()) {
      throw new NotFoundException("Thieu thong tin nhan vien (X-NhanVien-Id)");
    }
    try {
      return Integer.valueOf(header.trim());
    } catch (NumberFormatException e) {
      throw new NotFoundException("X-NhanVien-Id khong hop le");
    }
  }

  public static Integer scopedEmployeeId(String role, String employeeIdHeader, Integer requestedEmployeeId) {
    if (!isSelfOnly(role)) return requestedEmployeeId;
    Integer ownEmployeeId = employeeIdOrThrow(employeeIdHeader);
    if (requestedEmployeeId != null && !ownEmployeeId.equals(requestedEmployeeId)) {
      throw new ForbiddenException("Tai khoan hien tai chi duoc xem du lieu cua chinh minh");
    }
    return ownEmployeeId;
  }

  public static void requireCanAccessEmployee(String role, String employeeIdHeader, Integer targetEmployeeId) {
    if (!isSelfOnly(role)) return;
    Integer ownEmployeeId = employeeIdOrThrow(employeeIdHeader);
    if (targetEmployeeId == null || !ownEmployeeId.equals(targetEmployeeId)) {
      throw new ForbiddenException("Tai khoan hien tai chi duoc xem du lieu cua chinh minh");
    }
  }

  public static void requireAdminScope(String role) {
    if (isSelfOnly(role)) {
      throw new ForbiddenException("Tai khoan hien tai khong co quyen thuc hien thao tac nay");
    }
  }
}
