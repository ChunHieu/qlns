-- WorkTime migration for existing DB
-- 1) Backfill Thang from ThangNam (MM/YYYY -> YYYY-MM-01)
-- 2) Remove duplicate rows by (NhanVienID, Thang), keeping newest ID
-- 3) Enforce FK RESTRICT from luong -> thoigianlamviec

USE `qlns_new`;

UPDATE thoigianlamviec
SET Thang = STR_TO_DATE(CONCAT('01/', ThangNam), '%d/%m/%Y')
WHERE Thang IS NULL
  AND ThangNam IS NOT NULL
  AND ThangNam REGEXP '^[0-9]{2}/[0-9]{4}$';

DELETE t1
FROM thoigianlamviec t1
JOIN thoigianlamviec t2
  ON t1.NhanVienID = t2.NhanVienID
 AND t1.Thang = t2.Thang
 AND t1.ID < t2.ID;

ALTER TABLE luong
DROP FOREIGN KEY FK_Luong_ThoiGianLamViec_ThoiGianLamViecID;

ALTER TABLE luong
ADD CONSTRAINT FK_Luong_ThoiGianLamViec_ThoiGianLamViecID
FOREIGN KEY (ThoiGianLamViecID) REFERENCES thoigianlamviec(ID)
ON DELETE RESTRICT;
