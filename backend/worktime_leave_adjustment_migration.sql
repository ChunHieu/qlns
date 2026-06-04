USE qlns_new;

ALTER TABLE thoigianlamviec
  CHANGE COLUMN SoNgayCong SoNgayCongTinhLuong decimal(5,2) NOT NULL;

ALTER TABLE thoigianlamviec
  ADD COLUMN SoNgayCongGoc decimal(5,2) NOT NULL DEFAULT 0 AFTER NhanVienID,
  ADD COLUMN TongNgayNghiDaDuyet decimal(5,2) NOT NULL DEFAULT 0 AFTER SoNgayCongGoc;

UPDATE thoigianlamviec
SET SoNgayCongGoc = SoNgayCongTinhLuong,
    TongNgayNghiDaDuyet = 0
WHERE SoNgayCongGoc = 0 AND TongNgayNghiDaDuyet = 0;

CREATE TABLE IF NOT EXISTS `worktime_adjustment` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `NhanVienID` int NOT NULL,
  `ThoiGianLamViecID` int NOT NULL,
  `LeaveRequestID` int NOT NULL,
  `Thang` date NOT NULL,
  `SoNgayTru` decimal(5,2) NOT NULL,
  `LoaiNguon` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `CreatedAt` datetime(6) NOT NULL,
  PRIMARY KEY (`ID`),
  UNIQUE KEY `uq_worktime_adjustment_leave_worktime` (`LeaveRequestID`,`ThoiGianLamViecID`),
  KEY `IX_WorktimeAdjustment_NhanVienID` (`NhanVienID`),
  KEY `IX_WorktimeAdjustment_ThoiGianLamViecID` (`ThoiGianLamViecID`),
  CONSTRAINT `FK_WorktimeAdjustment_WorkTime` FOREIGN KEY (`ThoiGianLamViecID`) REFERENCES `thoigianlamviec` (`ID`) ON DELETE CASCADE,
  CONSTRAINT `FK_WorktimeAdjustment_LeaveRequest` FOREIGN KEY (`LeaveRequestID`) REFERENCES `donnghiphep` (`ID`) ON DELETE CASCADE,
  CONSTRAINT `FK_WorktimeAdjustment_NhanVien` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
