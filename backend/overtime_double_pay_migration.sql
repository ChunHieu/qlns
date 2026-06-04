USE qlns_new;

-- Run this script only after:
-- 1) leave_request_migration.sql
-- 2) worktime_leave_adjustment_migration.sql

-- If TongNgayTangCaDaDuyet does not exist yet, add it manually with:
-- ALTER TABLE thoigianlamviec
--   ADD COLUMN TongNgayTangCaDaDuyet decimal(5,2) NOT NULL DEFAULT 0 AFTER TongNgayNghiDaDuyet;

-- 1) Rename old adjustment column to generic adjustment column.
-- Skip this statement if SoNgayDieuChinh already exists.
ALTER TABLE worktime_adjustment
  CHANGE COLUMN SoNgayTru SoNgayDieuChinh decimal(5,2) NOT NULL;

-- 2) Normalize old source marker for existing leave rows.
UPDATE worktime_adjustment
SET LoaiNguon = 'NGHI_PHEP'
WHERE LoaiNguon = 'LEAVE_REQUEST';

-- 3) Rebuild worktime summary values from adjustment rows.
UPDATE thoigianlamviec t
LEFT JOIN (
  SELECT
    ThoiGianLamViecID,
    COALESCE(SUM(CASE WHEN SoNgayDieuChinh < 0 THEN -SoNgayDieuChinh ELSE 0 END), 0) AS TongNgayNghi,
    COALESCE(SUM(CASE WHEN SoNgayDieuChinh > 0 THEN SoNgayDieuChinh ELSE 0 END), 0) AS TongNgayTangCa
  FROM worktime_adjustment
  GROUP BY ThoiGianLamViecID
) a ON a.ThoiGianLamViecID = t.ID
SET t.TongNgayNghiDaDuyet = COALESCE(a.TongNgayNghi, 0),
    t.TongNgayTangCaDaDuyet = COALESCE(a.TongNgayTangCa, 0),
    t.SoNgayCongTinhLuong = GREATEST(0, t.SoNgayCongGoc - COALESCE(a.TongNgayNghi, 0))
WHERE t.ID > 0;
