-- Payroll data cleanup + constraints
-- Run on DB qlns_new (or your target DB) after backing up.

USE `qlns_new`;

-- 1) Remove payroll rows where worktime does not belong to employee.
DELETE l
FROM luong l
LEFT JOIN thoigianlamviec t ON t.ID = l.ThoiGianLamViecID
WHERE t.ID IS NULL OR t.NhanVienID <> l.NhanVienID;

-- 2) Keep only newest payroll row for duplicate (NhanVienID, ThoiGianLamViecID).
DELETE l1
FROM luong l1
JOIN luong l2
  ON l1.NhanVienID = l2.NhanVienID
 AND l1.ThoiGianLamViecID = l2.ThoiGianLamViecID
 AND l1.ID < l2.ID;

-- 3) Add unique index to prevent duplicates from now on.
ALTER TABLE luong
ADD UNIQUE KEY uq_luong_nhanvien_thoigian (NhanVienID, ThoiGianLamViecID);
