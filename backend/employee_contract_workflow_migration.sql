-- Run once on databases that do not yet have the workflow columns below.
-- This script is not idempotent; it is intended for fresh environments.

ALTER TABLE nhanvien
  ADD COLUMN TrangThai varchar(50) NOT NULL DEFAULT 'PENDING_CONTRACT',
  ADD COLUMN CreatedByUserId int NULL,
  ADD COLUMN CreatedAt datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN UpdatedByUserId int NULL,
  ADD COLUMN UpdatedAt datetime NULL;

ALTER TABLE hopdong
  ADD COLUMN PhongBanID int NOT NULL DEFAULT 1,
  ADD COLUMN ChucVuID int NOT NULL DEFAULT 1,
  ADD COLUMN DiaDiemLamViec varchar(255) NULL,
  ADD COLUMN TrangThai varchar(50) NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN NgayGui datetime NULL,
  ADD COLUMN SignedFileUrl varchar(1000) NULL,
  ADD COLUMN NguoiKyAdmin varchar(255) NULL,
  ADD COLUMN NgayKyAdmin datetime NULL,
  ADD COLUMN ChuKyAdminUrl longtext NULL,
  ADD COLUMN NguoiKyNhanVien varchar(255) NULL,
  ADD COLUMN NgayKyNhanVien datetime NULL,
  ADD COLUMN ChuKyNhanVienUrl longtext NULL,
  ADD COLUMN CreatedByUserId int NULL,
  ADD COLUMN CreatedAt datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN UpdatedByUserId int NULL,
  ADD COLUMN UpdatedAt datetime NULL;

ALTER TABLE quatrinhcongtac
  ADD COLUMN HopDongID int NULL;
