-- Payroll items migration
-- Run this before deploying the new payroll API/UI.

CREATE TABLE IF NOT EXISTS `luong_chitiet` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `LuongID` int NOT NULL,
  `Loai` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `RefID` int NOT NULL,
  `TenMuc` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `SoTien` int NOT NULL,
  PRIMARY KEY (`ID`),
  KEY `IX_LuongChiTiet_LuongID` (`LuongID`),
  CONSTRAINT `FK_LuongChiTiet_Luong` FOREIGN KEY (`LuongID`) REFERENCES `luong` (`ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `luong_chitiet` (`LuongID`, `Loai`, `RefID`, `TenMuc`, `SoTien`)
SELECT l.`ID`, 'PHU_CAP', l.`PhuCapID`, l.`TenPhuCapID`, pc.`SoTienPhuCap`
FROM `luong` l
JOIN `phucap` pc ON pc.`ID` = l.`PhuCapID`
LEFT JOIN `luong_chitiet` ct
  ON ct.`LuongID` = l.`ID` AND ct.`Loai` = 'PHU_CAP' AND ct.`RefID` = l.`PhuCapID`
WHERE l.`PhuCapID` <> 0 AND ct.`ID` IS NULL;

INSERT INTO `luong_chitiet` (`LuongID`, `Loai`, `RefID`, `TenMuc`, `SoTien`)
SELECT l.`ID`, 'KHEN_THUONG', l.`KhenThuongID`, l.`LyDoKhenThuongID`, kt.`SoTienKhenThuong`
FROM `luong` l
JOIN `khenthuong` kt ON kt.`ID` = l.`KhenThuongID`
LEFT JOIN `luong_chitiet` ct
  ON ct.`LuongID` = l.`ID` AND ct.`Loai` = 'KHEN_THUONG' AND ct.`RefID` = l.`KhenThuongID`
WHERE l.`KhenThuongID` <> 0 AND ct.`ID` IS NULL;

INSERT INTO `luong_chitiet` (`LuongID`, `Loai`, `RefID`, `TenMuc`, `SoTien`)
SELECT l.`ID`, 'KHOAN_TRU', l.`KhoanTruID`, l.`TenKhoanTruID`, tr.`SoTien`
FROM `luong` l
JOIN `khoantru` tr ON tr.`ID` = l.`KhoanTruID`
LEFT JOIN `luong_chitiet` ct
  ON ct.`LuongID` = l.`ID` AND ct.`Loai` = 'KHOAN_TRU' AND ct.`RefID` = l.`KhoanTruID`
WHERE l.`KhoanTruID` <> 0 AND ct.`ID` IS NULL;
