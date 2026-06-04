USE qlns_new;

CREATE TABLE IF NOT EXISTS `donnghiphep` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaDon` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `NhanVienID` int NOT NULL,
  `LoaiDon` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `TuNgay` datetime(6) NOT NULL,
  `DenNgay` datetime(6) NOT NULL,
  `SoNgay` double NOT NULL,
  `LyDo` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TrangThai` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `NguoiDuyetID` int DEFAULT NULL,
  `GhiChuDuyet` longtext COLLATE utf8mb4_unicode_ci,
  `CreatedAt` datetime(6) NOT NULL,
  `UpdatedAt` datetime(6) NOT NULL,
  PRIMARY KEY (`ID`),
  UNIQUE KEY `uq_donnghiphep_madon` (`MaDon`),
  KEY `IX_DonNghiPhep_NhanVienID` (`NhanVienID`),
  KEY `IX_DonNghiPhep_TrangThai` (`TrangThai`),
  KEY `IX_DonNghiPhep_NguoiDuyetID` (`NguoiDuyetID`),
  CONSTRAINT `FK_DonNghiPhep_NhanVien` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`),
  CONSTRAINT `FK_DonNghiPhep_NguoiDuyet` FOREIGN KEY (`NguoiDuyetID`) REFERENCES `nguoidung` (`ID`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
