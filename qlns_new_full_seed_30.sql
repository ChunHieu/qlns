-- Full create + seed dataset for MySQL 8+ (30 employees) with tight relationships
-- Target DB: qlns_new
-- Run:
--   mysql -u root -p < qlns_new_full_seed_30.sql
--
-- Note about login:
--   Each user has TenDangNhap = nvXXXX (XXXX = NhanVien.ID)
--   Password is a shared bcrypt hash (unknown plaintext). Reset via identity-service dev endpoint:
--     POST http://localhost:8787/identity/auth/dev/set-password
--     Header: X-Dev-Key: dev-setup-key
--     Body: {"username":"nv0001","newPassword":"123456"}

/*!50503 SET NAMES utf8mb4 */;
SET FOREIGN_KEY_CHECKS=0;
DROP DATABASE IF EXISTS `qlns_new`;
CREATE DATABASE `qlns_new` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `qlns_new`;
SET FOREIGN_KEY_CHECKS=1;

-- =========================
-- 1) LOOKUP TABLES
-- =========================

CREATE TABLE `bangcap` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaBangCap` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenBangCap` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `chucvu` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaChucVu` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenChucVu` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `LuongCoBan` int NOT NULL,
  `MoTa` longtext COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `chuyenmon` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaChuyenMon` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenChuyenMon` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `dantoc` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaDanToc` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenDanToc` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `phongban` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaPhongBan` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenPhongBan` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `phucap` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `TenPhuCap` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `SoTienPhuCap` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `khenthuong` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaKhenThuong` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `LyDoKhenThuong` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `SoTienKhenThuong` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `khoantru` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaKhoanTru` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenKhoanTru` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `SoTien` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `luongcoban` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `TenLuongCoBan` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `SoTien` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `quoctich` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaQuocTich` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenQuocTich` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `tongiao` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaTonGiao` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenTonGiao` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `trinhdo` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaTrinhDo` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenTrinhDo` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed lookup data (kept compact but realistic)
INSERT INTO bangcap (MaBangCap, TenBangCap) VALUES
('MBC0001','Cu nhan Kinh doanh'),
('MBC0002','Ky su Cong nghe thong tin'),
('MBC0003','Ky su Cong nghe phan mem'),
('MBC0004','Cu nhan Kinh te'),
('MBC0005','Thac si'),
('MBC0006','Tien si'),
('MBC0007','Cao dang'),
('MBC0008','Khong'),
('MBC0100','Cu nhan Ke toan'),
('MBC0101','Cu nhan Marketing'),
('MBC0102','Cu nhan Quan tri nhan luc'),
('MBC0200','Chung chi TOEIC'),
('MBC0201','Chung chi IELTS'),
('MBC0202','Chung chi MOS');

INSERT INTO chucvu (MaChucVu, TenChucVu, LuongCoBan, MoTa) VALUES
('MCV0100','Tong giam doc',50000000,'Dieu hanh toan cong ty'),
('MCV0101','Giam doc',35000000,'Dieu hanh khoi'),
('MCV0200','Truong phong',25000000,'Quan ly phong ban'),
('MCV0300','Team lead',20000000,'Quan ly nhom'),
('MCV0400','Chuyen vien',14000000,'Nhan vien chuyen mon'),
('MCV0500','Nhan vien',10000000,'Nhan vien van phong'),
('MCV0600','Ke toan',13000000,'Ke toan'),
('MCV0700','Nhan su',12000000,'HR'),
('MCV0800','Lap trinh vien',15000000,'Developer'),
('MCV0900','Cham soc khach hang',9500000,'CSKH');

INSERT INTO chuyenmon (MaChuyenMon, TenChuyenMon) VALUES
('MCM0001','Tai chinh va ke toan'),
('MCM0002','Lap trinh va phat trien phan mem'),
('MCM0003','Marketing va quang cao'),
('MCM0004','Quan ly du an'),
('MCM0005','Phan tich du lieu'),
('MCM0006','Nhan su'),
('MCM0007','Van hanh / Hanh chinh'),
('MCM0008','CSKH / Dich vu khach hang');

INSERT INTO dantoc (MaDanToc, TenDanToc) VALUES
('MDT0001','Kinh'),
('MDT0002','Khmer'),
('MDT0003','Tay'),
('MDT0004','Muong'),
('MDT0005','Nung'),
('MDT0006','Dao');

INSERT INTO phongban (MaPhongBan, TenPhongBan) VALUES
('MPB0001','Ban giam doc'),
('MPB0002','Phong IT'),
('MPB0003','Phong Nhan su'),
('MPB0004','Phong Ke toan'),
('MPB0005','Phong Kinh doanh'),
('MPB0006','Phong Marketing'),
('MPB0007','Phong CSKH'),
('MPB0008','Phong Hanh chinh');

INSERT INTO phucap (TenPhuCap, SoTienPhuCap) VALUES
('Bao hiem y te',1250000),
('Phu cap an trua / di chuyen',2000000),
('Khong',0);

INSERT INTO khenthuong (MaKhenThuong, LyDoKhenThuong, SoTienKhenThuong) VALUES
('MKT0001','Vuot KPI',600000),
('MKT0002','Sieng nang',700000),
('MKT0003','Hoan thanh du an',800000),
('MKT0004','Khong',0);

INSERT INTO khoantru (MaKhoanTru, TenKhoanTru, SoTien) VALUES
('MKTR0001','Di tre',200000),
('MKTR0002','Nghi phep',300000),
('MKTR0003','Bao hiem (thang)',95000),
('MKTR0004','Bao hiem (nam)',1150000),
('MKTR0005','Khong',0);

INSERT INTO luongcoban (TenLuongCoBan, SoTien) VALUES
('Bac 1',8000000),
('Bac 2',10000000),
('Bac 3',12000000);

INSERT INTO quoctich (MaQuocTich, TenQuocTich) VALUES
('MQT0001','Viet Nam');

INSERT INTO tongiao (MaTonGiao, TenTonGiao) VALUES
('MTG0001','Dao Phat'),
('MTG0002','Dao Thien chua'),
('MTG0003','Khong');

INSERT INTO trinhdo (MaTrinhDo, TenTrinhDo) VALUES
('MTD0001','Dai hoc'),
('MTD0002','Cao dang'),
('MTD0003','Thac si'),
('MTD0004','Tien si'),
('MTD0005','THPT'),
('MTD0006','Khong');

-- =========================
-- 2) CORE TABLES
-- =========================

CREATE TABLE `nhanvien` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaNV` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenNV` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `HinhAnh` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `NgaySinh` datetime(6) NOT NULL,
  `NoiSinh` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `GioiTinh` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `DanTocID` int NOT NULL,
  `Email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `SDT` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `CCCD` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `NgayCap` datetime(6) NOT NULL,
  `NoiCap` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `DiaChi` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `TrinhDoID` int NOT NULL,
  `PhongBanID` int NOT NULL,
  `ChucVuID` int NOT NULL,
  `BangCapID` int NOT NULL,
  `ChuyenMonID` int NOT NULL,
  `QuocTichID` int NOT NULL,
  `TonGiaoID` int NOT NULL,
  PRIMARY KEY (`ID`),
  UNIQUE KEY `uq_nhanvien_email` (`Email`),
  UNIQUE KEY `uq_nhanvien_cccd` (`CCCD`),
  KEY `IX_NhanVien_BangCapID` (`BangCapID`),
  KEY `IX_NhanVien_ChucVuID` (`ChucVuID`),
  KEY `IX_NhanVien_ChuyenMonID` (`ChuyenMonID`),
  KEY `IX_NhanVien_DanTocID` (`DanTocID`),
  KEY `IX_NhanVien_PhongBanID` (`PhongBanID`),
  KEY `IX_NhanVien_QuocTichID` (`QuocTichID`),
  KEY `IX_NhanVien_TonGiaoID` (`TonGiaoID`),
  KEY `IX_NhanVien_TrinhDoID` (`TrinhDoID`),
  CONSTRAINT `FK_NhanVien_BangCap_BangCapID` FOREIGN KEY (`BangCapID`) REFERENCES `bangcap` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_NhanVien_ChucVu_ChucVuID` FOREIGN KEY (`ChucVuID`) REFERENCES `chucvu` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_NhanVien_ChuyenMon_ChuyenMonID` FOREIGN KEY (`ChuyenMonID`) REFERENCES `chuyenmon` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_NhanVien_DanToc_DanTocID` FOREIGN KEY (`DanTocID`) REFERENCES `dantoc` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_NhanVien_PhongBan_PhongBanID` FOREIGN KEY (`PhongBanID`) REFERENCES `phongban` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_NhanVien_QuocTich_QuocTichID` FOREIGN KEY (`QuocTichID`) REFERENCES `quoctich` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_NhanVien_TonGiao_TonGiaoID` FOREIGN KEY (`TonGiaoID`) REFERENCES `tongiao` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_NhanVien_TrinhDo_TrinhDoID` FOREIGN KEY (`TrinhDoID`) REFERENCES `trinhdo` (`ID`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `nguoidung` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `NhanVienID` int NOT NULL,
  `EmailID` longtext COLLATE utf8mb4_unicode_ci,
  `SDTID` longtext COLLATE utf8mb4_unicode_ci,
  `DiaChiID` longtext COLLATE utf8mb4_unicode_ci,
  `TenDangNhap` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `MatKhau` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Quyen` int NOT NULL,
  PRIMARY KEY (`ID`),
  UNIQUE KEY `uq_nguoidung_tendangnhap` (`TenDangNhap`),
  KEY `IX_NguoiDung_NhanVienID` (`NhanVienID`),
  CONSTRAINT `FK_NguoiDung_NhanVien_NhanVienID` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `hopdong` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaHopDong` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `NhanVienID` int NOT NULL,
  `NgayVaoLam` datetime(6) NOT NULL,
  `NgayKetThuc` datetime(6) NOT NULL,
  `MoTa` longtext COLLATE utf8mb4_unicode_ci,
  `NgayKy` datetime(6) NOT NULL,
  PRIMARY KEY (`ID`),
  KEY `IX_HopDong_NhanVienID` (`NhanVienID`),
  CONSTRAINT `FK_HopDong_NhanVien_NhanVienID` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `quatrinhcongtac` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `NhanVienID` int NOT NULL,
  `TuNgay` datetime(6) NOT NULL,
  `DenNgay` datetime(6) DEFAULT NULL,
  `ChucVuID` int NOT NULL,
  `PhongBanID` int NOT NULL,
  `DiaDiem` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `MoTa` longtext COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`ID`),
  KEY `IX_WorkHistory_NhanVienID` (`NhanVienID`),
  KEY `IX_WorkHistory_ChucVuID` (`ChucVuID`),
  KEY `IX_WorkHistory_PhongBanID` (`PhongBanID`),
  CONSTRAINT `FK_WorkHistory_NhanVien_NhanVienID` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`) ON DELETE CASCADE,
  CONSTRAINT `FK_WorkHistory_ChucVu_ChucVuID` FOREIGN KEY (`ChucVuID`) REFERENCES `chucvu` (`ID`),
  CONSTRAINT `FK_WorkHistory_PhongBan_PhongBanID` FOREIGN KEY (`PhongBanID`) REFERENCES `phongban` (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `congtac` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaCongTac` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `NhanVienID` int NOT NULL,
  `NgayBatDau` datetime(6) NOT NULL,
  `NgayKetThuc` datetime(6) NOT NULL,
  `DiaDiem` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `MucDich` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TrangThai` tinyint(1) NOT NULL,
  PRIMARY KEY (`ID`),
  KEY `IX_CongTac_NhanVienID` (`NhanVienID`),
  CONSTRAINT `FK_CongTac_NhanVien_NhanVienID` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `thoigianlamviec` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `NhanVienID` int NOT NULL,
  `SoNgayCong` int NOT NULL,
  `ThangNam` varchar(50) DEFAULT NULL,
  `Thang` date DEFAULT NULL,
  PRIMARY KEY (`ID`),
  UNIQUE KEY `uq_tglv_nv_thang` (`NhanVienID`, `Thang`),
  KEY `IX_ThoiGianLamViec_NhanVienID` (`NhanVienID`),
  CONSTRAINT `FK_ThoiGianLamViec_NhanVien_NhanVienID` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `luong` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `NhanVienID` int NOT NULL,
  `ChucVuID` int NOT NULL,
  `ThoiGianLamViecID` int NOT NULL,
  `LuongCoBanID` int NOT NULL,
  `PhuCapID` int NOT NULL,
  `KhenThuongID` int NOT NULL,
  `KhoanTruID` int NOT NULL,
  `TongThuNhap` float NOT NULL,
  `NgayThanhToan` datetime(6) NOT NULL,
  `PhuongThucThanhToan` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenKhoanTruID` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `LyDoKhenThuongID` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `TenPhuCapID` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`ID`),
  KEY `IX_Luong_ChucVuID` (`ChucVuID`),
  KEY `IX_Luong_KhenThuongID` (`KhenThuongID`),
  KEY `IX_Luong_KhoanTruID` (`KhoanTruID`),
  KEY `IX_Luong_NhanVienID` (`NhanVienID`),
  KEY `IX_Luong_PhuCapID` (`PhuCapID`),
  KEY `IX_Luong_ThoiGianLamViecID` (`ThoiGianLamViecID`),
  KEY `IX_Luong_LuongCoBanID` (`LuongCoBanID`),
  CONSTRAINT `FK_Luong_ChucVu_ChucVuID` FOREIGN KEY (`ChucVuID`) REFERENCES `chucvu` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_Luong_KhenThuong_KhenThuongID` FOREIGN KEY (`KhenThuongID`) REFERENCES `khenthuong` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_Luong_KhoanTru_KhoanTruID` FOREIGN KEY (`KhoanTruID`) REFERENCES `khoantru` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_Luong_LuongCoBan_LuongCoBanID` FOREIGN KEY (`LuongCoBanID`) REFERENCES `luongcoban` (`ID`),
  CONSTRAINT `FK_Luong_NhanVien_NhanVienID` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`),
  CONSTRAINT `FK_Luong_PhuCap_PhuCapID` FOREIGN KEY (`PhuCapID`) REFERENCES `phucap` (`ID`) ON DELETE RESTRICT,
  CONSTRAINT `FK_Luong_ThoiGianLamViec_ThoiGianLamViecID` FOREIGN KEY (`ThoiGianLamViecID`) REFERENCES `thoigianlamviec` (`ID`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =========================
-- 3) SEED 30 EMPLOYEES + RELATIONS
-- =========================

-- Employees: 30 rows with Vietnamese names (UTF-8) (ID 1..30)
DROP TEMPORARY TABLE IF EXISTS seed_people;
CREATE TEMPORARY TABLE seed_people (
  i INT PRIMARY KEY,
  TenNV VARCHAR(100) NOT NULL,
  GioiTinh VARCHAR(10) NOT NULL,
  NgaySinh DATE NOT NULL,
  NoiSinh VARCHAR(255) NOT NULL,
  DiaChi VARCHAR(255) NOT NULL,
  Email VARCHAR(255) NOT NULL
);

INSERT INTO seed_people (i, TenNV, GioiTinh, NgaySinh, NoiSinh, DiaChi, Email) VALUES
 (1, 'Nguyễn Trọng Đức', 'Nam', '1996-03-12', 'Hà Nội', 'Cầu Giấy, Hà Nội', 'nv0001@example.com'),
 (2, 'Trần Thị Kim Hương', 'Nữ', '2000-08-21', 'Kiên Giang', 'Rạch Giá, Kiên Giang', 'nv0002@example.com'),
 (3, 'Nguyễn Văn An', 'Nam', '1999-06-16', 'TP Hồ Chí Minh', 'Quận 1, TP Hồ Chí Minh', 'nv0003@example.com'),
 (4, 'Lê Minh Khoa', 'Nam', '1997-11-05', 'Đà Nẵng', 'Hải Châu, Đà Nẵng', 'nv0004@example.com'),
 (5, 'Phạm Thị Mai', 'Nữ', '1998-02-18', 'TP Hồ Chí Minh', 'Bình Thạnh, TP Hồ Chí Minh', 'nv0005@example.com'),
 (6, 'Võ Quốc Huy', 'Nam', '1995-09-30', 'Cần Thơ', 'Ninh Kiều, Cần Thơ', 'nv0006@example.com'),
 (7, 'Hoàng Thị Thảo', 'Nữ', '2001-01-09', 'Hà Nội', 'Đống Đa, Hà Nội', 'nv0007@example.com'),
 (8, 'Bùi Văn Long', 'Nam', '1996-07-14', 'Hải Phòng', 'Lê Chân, Hải Phòng', 'nv0008@example.com'),
 (9, 'Đặng Thị Lan', 'Nữ', '1999-12-02', 'TP Hồ Chí Minh', 'Quận 7, TP Hồ Chí Minh', 'nv0009@example.com'),
 (10, 'Nguyễn Thái Hoàng', 'Nam', '1998-05-27', 'An Giang', 'Long Xuyên, An Giang', 'nv0010@example.com'),
 (11, 'Trương Gia Bảo', 'Nam', '1997-04-08', 'Hà Nội', 'Thanh Xuân, Hà Nội', 'nv0011@example.com'),
 (12, 'Đỗ Thị Ngân', 'Nữ', '2000-10-19', 'Đà Nẵng', 'Liên Chiểu, Đà Nẵng', 'nv0012@example.com'),
 (13, 'Nguyễn Quang Hiếu', 'Nam', '1996-01-23', 'TP Hồ Chí Minh', 'Thủ Đức, TP Hồ Chí Minh', 'nv0013@example.com'),
 (14, 'Phan Thị Hồng', 'Nữ', '1995-06-03', 'Cần Thơ', 'Cái Răng, Cần Thơ', 'nv0014@example.com'),
 (15, 'Lương Minh Tuấn', 'Nam', '1999-03-15', 'Hà Nội', 'Ba Đình, Hà Nội', 'nv0015@example.com'),
 (16, 'Mai Thị Ngọc', 'Nữ', '2001-09-11', 'TP Hồ Chí Minh', 'Tân Bình, TP Hồ Chí Minh', 'nv0016@example.com'),
 (17, 'Ngô Văn Phúc', 'Nam', '1994-12-28', 'Đà Nẵng', 'Sơn Trà, Đà Nẵng', 'nv0017@example.com'),
 (18, 'Vũ Thị Thúy', 'Nữ', '1998-07-07', 'Hà Nội', 'Hoàng Mai, Hà Nội', 'nv0018@example.com'),
 (19, 'Đặng Quang Trung', 'Nam', '1995-02-02', 'TP Hồ Chí Minh', 'Gò Vấp, TP Hồ Chí Minh', 'nv0019@example.com'),
 (20, 'Trần Văn Nam', 'Nam', '1997-06-25', 'Bình Dương', 'Dĩ An, Bình Dương', 'nv0020@example.com'),
 (21, 'Nguyễn Thị Thanh', 'Nữ', '2000-03-09', 'Đồng Nai', 'Biên Hòa, Đồng Nai', 'nv0021@example.com'),
 (22, 'Lê Văn Sơn', 'Nam', '1996-10-01', 'TP Hồ Chí Minh', 'Quận 3, TP Hồ Chí Minh', 'nv0022@example.com'),
 (23, 'Phạm Thị Hà', 'Nữ', '1999-01-29', 'Hà Nội', 'Long Biên, Hà Nội', 'nv0023@example.com'),
 (24, 'Võ Minh Trí', 'Nam', '1998-08-13', 'Đà Nẵng', 'Cẩm Lệ, Đà Nẵng', 'nv0024@example.com'),
 (25, 'Hoàng Văn Kiệt', 'Nam', '1995-05-16', 'TP Hồ Chí Minh', 'Quận 10, TP Hồ Chí Minh', 'nv0025@example.com'),
 (26, 'Đỗ Thị Quyên', 'Nữ', '2001-11-22', 'Cần Thơ', 'Bình Thủy, Cần Thơ', 'nv0026@example.com'),
 (27, 'Bùi Thị Hạnh', 'Nữ', '1997-09-05', 'Hà Nội', 'Nam Từ Liêm, Hà Nội', 'nv0027@example.com'),
 (28, 'Nguyễn Văn Khang', 'Nam', '1996-04-20', 'TP Hồ Chí Minh', 'Quận 5, TP Hồ Chí Minh', 'nv0028@example.com'),
 (29, 'Trần Thị Linh', 'Nữ', '1998-12-12', 'Đà Nẵng', 'Ngũ Hành Sơn, Đà Nẵng', 'nv0029@example.com'),
 (30, 'Lê Quốc Việt', 'Nam', '1994-07-31', 'Hà Nội', 'Hà Đông, Hà Nội', 'nv0030@example.com');

INSERT INTO nhanvien
(MaNV, TenNV, HinhAnh, NgaySinh, NoiSinh, GioiTinh, DanTocID, Email, SDT, CCCD, NgayCap, NoiCap, DiaChi,
 TrinhDoID, PhongBanID, ChucVuID, BangCapID, ChuyenMonID, QuocTichID, TonGiaoID)
SELECT
  CONCAT('MNV', LPAD(p.i, 4, '0')) AS MaNV,
  p.TenNV,
  CONCAT('avatar-', p.i, '.jpg') AS HinhAnh,
  CONCAT(p.NgaySinh, ' 00:00:00.000000') AS NgaySinh,
  p.NoiSinh,
  p.GioiTinh,
  1 + (p.i % 6) AS DanTocID,
  p.Email,
  CONCAT('09', LPAD(10000000 + p.i, 8, '0')) AS SDT,
  CONCAT('0', LPAD(880000000000 + p.i, 12, '0')) AS CCCD,
  DATE_ADD('2024-01-01 00:00:00.000000', INTERVAL (p.i % 12) MONTH) AS NgayCap,
  'Cục Cảnh sát QLHC về TTXH' AS NoiCap,
  p.DiaChi,
  ELT(1 + (p.i % 6), 1, 2, 5, 3, 6, 1) AS TrinhDoID,
  ELT(1 + (p.i % 8), 1, 2, 3, 4, 5, 6, 7, 8) AS PhongBanID,
  CASE
    WHEN p.i IN (1) THEN 1              -- Tong giam doc
    WHEN p.i IN (2,3) THEN 2            -- Giam doc
    WHEN p.i IN (4,5,6) THEN 3          -- Truong phong
    WHEN p.i IN (7,8,9,10) THEN 4       -- Team lead
    WHEN p.i % 5 = 0 THEN 6             -- Ke toan
    WHEN p.i % 7 = 0 THEN 7             -- HR
    WHEN p.i % 3 = 0 THEN 8             -- Dev
    ELSE 5                              -- Chuyen vien
  END AS ChucVuID,
  ELT(1 + (p.i % 12), 1,2,3,4,5,6,7,8,9,10,11,12) AS BangCapID,
  ELT(1 + (p.i % 8), 1,2,3,4,5,6,7,8) AS ChuyenMonID,
  1 AS QuocTichID,
  ELT(1 + (p.i % 3), 3,1,2) AS TonGiaoID
FROM seed_people p;

-- Users (30): username = nvXXXX (XXXX = NhanVien.ID), deterministic and unique.
INSERT INTO nguoidung (NhanVienID, EmailID, SDTID, DiaChiID, TenDangNhap, MatKhau, Quyen)
SELECT
  nv.ID,
  nv.Email,
  nv.SDT,
  nv.DiaChi,
  CONCAT('nv', LPAD(nv.ID, 4, '0')) AS TenDangNhap,
  '$2a$10$aEW7atYE.4/3YNZ/d7fVSOn7Kmv22w9Ck0T3MlnwEAIbPRRiNDBHm' AS MatKhau,
  CASE
    WHEN nv.ID = 1 THEN 1
    WHEN nv.ID IN (2,3,4) THEN 2
    ELSE 0
  END AS Quyen
FROM nhanvien nv;

-- Contracts: 1 per employee
-- Contract strategy:
-- - Most employees: 1 contract
-- - Some employees: contract ended and renew (2 contracts)
INSERT INTO hopdong (MaHopDong, NhanVienID, NgayVaoLam, NgayKetThuc, MoTa, NgayKy)
SELECT
  CONCAT('MHD', LPAD(nv.ID, 4, '0'), '-01') AS MaHopDong,
  nv.ID,
  DATE_ADD('2023-01-01 08:00:00.000000', INTERVAL (nv.ID % 18) MONTH) AS NgayVaoLam,
  CASE
    WHEN (nv.ID % 6 = 0) THEN '2024-12-31 18:00:00.000000'
    ELSE DATE_ADD('2027-01-01 08:00:00.000000', INTERVAL (nv.ID % 12) MONTH)
  END AS NgayKetThuc,
  '<p>Hop dong lao dong</p>' AS MoTa,
  DATE_ADD('2023-01-05 08:00:00.000000', INTERVAL (nv.ID % 18) MONTH) AS NgayKy
FROM nhanvien nv;

-- Renewed contracts for ~1/6 employees (ID % 6 = 0)
INSERT INTO hopdong (MaHopDong, NhanVienID, NgayVaoLam, NgayKetThuc, MoTa, NgayKy)
SELECT
  CONCAT('MHD', LPAD(nv.ID, 4, '0'), '-02') AS MaHopDong,
  nv.ID,
  '2025-01-01 08:00:00.000000' AS NgayVaoLam,
  DATE_ADD('2028-01-01 08:00:00.000000', INTERVAL (nv.ID % 12) MONTH) AS NgayKetThuc,
  '<p>Gia han hop dong</p>' AS MoTa,
  '2024-12-15 08:00:00.000000' AS NgayKy
FROM nhanvien nv
WHERE (nv.ID % 6 = 0);

-- Work history (quatrinhcongtac): realistic multi-stage career progression.
-- Rules:
-- - Everyone has a starting assignment from 01/01/2023.
-- - Some employees have 2, 3, or 4 stages (i.e., 1 to 3 promotions/transfers).
-- - No overlaps, and at most one open-ended row (DenNgay IS NULL) per employee.
--
-- Grouping by employee ID:
-- - ID % 10 = 0  => 4 stages (2023, 2024, 2025, 2026+)
-- - else ID % 5 = 0 => 3 stages (2023-2024, 2025, 2026+)
-- - else ID % 6 = 0 => 2 stages (2023-2025, 2026+)
-- - else => 1 stage (2023+)

-- Stage 1: from 2023-01-01
INSERT INTO quatrinhcongtac (NhanVienID, TuNgay, DenNgay, ChucVuID, PhongBanID, DiaDiem, MoTa)
SELECT
  nv.ID,
  '2023-01-01 08:00:00.000000',
  CASE
    WHEN (nv.ID % 10 = 0) THEN '2023-12-31 18:00:00.000000'
    WHEN (nv.ID % 5 = 0) THEN '2024-12-31 18:00:00.000000'
    WHEN (nv.ID % 6 = 0) THEN '2025-12-31 18:00:00.000000'
    ELSE NULL
  END AS DenNgay,
  nv.ChucVuID,
  nv.PhongBanID,
  nv.NoiSinh,
  'Nhân sự/bố trí ban đầu'
FROM nhanvien nv;

-- Helper: next position in a simple ladder
-- (Nhan vien/Chuyen vien/HR/Ke toan/Dev/... -> Team lead -> Truong phong -> Giam doc -> Tong giam doc (cap))
-- IDs in this seed's chucvu:
-- 1 Tong giam doc, 2 Giam doc, 3 Truong phong, 4 Team lead, 5 Chuyen vien, 6 Ke toan, 7 Nhan su, 8 Dev, 9 CSKH, 10 (if any)

-- Stage 2 (2024): only for ID % 10 = 0
INSERT INTO quatrinhcongtac (NhanVienID, TuNgay, DenNgay, ChucVuID, PhongBanID, DiaDiem, MoTa)
SELECT
  nv.ID,
  '2024-01-01 08:00:00.000000',
  '2024-12-31 18:00:00.000000',
  CASE
    WHEN nv.ChucVuID IN (5,6,7,8,9,10) THEN 4
    WHEN nv.ChucVuID = 4 THEN 3
    WHEN nv.ChucVuID = 3 THEN 2
    ELSE nv.ChucVuID
  END AS ChucVuID,
  nv.PhongBanID,
  nv.NoiSinh,
  'Luân chuyển/thăng chức'
FROM nhanvien nv
WHERE (nv.ID % 10 = 0);

-- Stage 3 (2025):
-- - for ID % 10 = 0 (third step)
-- - for ID % 5 = 0 but not %10 (first step)
INSERT INTO quatrinhcongtac (NhanVienID, TuNgay, DenNgay, ChucVuID, PhongBanID, DiaDiem, MoTa)
SELECT
  nv.ID,
  '2025-01-01 08:00:00.000000',
  '2025-12-31 18:00:00.000000',
  CASE
    WHEN (nv.ID % 10 = 0) THEN
      CASE
        WHEN nv.ChucVuID IN (5,6,7,8,9,10) THEN 3
        WHEN nv.ChucVuID = 4 THEN 2
        WHEN nv.ChucVuID = 3 THEN 2
        ELSE nv.ChucVuID
      END
    ELSE
      CASE
        WHEN nv.ChucVuID IN (5,6,7,8,9,10) THEN 4
        WHEN nv.ChucVuID = 4 THEN 3
        WHEN nv.ChucVuID = 3 THEN 2
        ELSE nv.ChucVuID
      END
  END AS ChucVuID,
  nv.PhongBanID,
  nv.NoiSinh,
  'Luân chuyển/thăng chức'
FROM nhanvien nv
WHERE (nv.ID % 10 = 0) OR ((nv.ID % 5 = 0) AND (nv.ID % 10 <> 0));

-- Stage 4 (2026+):
-- - for ID % 10 = 0 (fourth step)
-- - for ID % 5 = 0 but not %10 (second step)
-- - for ID % 6 = 0 but not %5 (single step)
INSERT INTO quatrinhcongtac (NhanVienID, TuNgay, DenNgay, ChucVuID, PhongBanID, DiaDiem, MoTa)
SELECT
  nv.ID,
  '2026-01-01 08:00:00.000000',
  NULL,
  CASE
    WHEN (nv.ID % 10 = 0) THEN
      CASE
        WHEN nv.ChucVuID IN (5,6,7,8,9,10) THEN 2
        WHEN nv.ChucVuID = 4 THEN 2
        WHEN nv.ChucVuID = 3 THEN 2
        WHEN nv.ChucVuID = 2 THEN 1
        ELSE nv.ChucVuID
      END
    WHEN (nv.ID % 5 = 0) THEN
      CASE
        WHEN nv.ChucVuID IN (5,6,7,8,9,10) THEN 3
        WHEN nv.ChucVuID = 4 THEN 2
        WHEN nv.ChucVuID = 3 THEN 2
        ELSE nv.ChucVuID
      END
    ELSE
      CASE
        WHEN nv.ChucVuID IN (5,6,7,8,9,10) THEN 4
        WHEN nv.ChucVuID = 4 THEN 3
        WHEN nv.ChucVuID = 3 THEN 2
        ELSE nv.ChucVuID
      END
  END AS ChucVuID,
  CASE WHEN nv.PhongBanID = 8 THEN 3 ELSE nv.PhongBanID END,
  nv.NoiSinh,
  'Điều chuyển/bổ nhiệm'
FROM nhanvien nv
WHERE (nv.ID % 10 = 0)
   OR (nv.ID % 5 = 0)
   OR ((nv.ID % 6 = 0) AND (nv.ID % 5 <> 0));

-- Keep nhanvien current position/department consistent with current (open-ended) work history
UPDATE nhanvien nv
JOIN quatrinhcongtac w ON w.NhanVienID = nv.ID AND w.DenNgay IS NULL
SET nv.ChucVuID = w.ChucVuID,
    nv.PhongBanID = w.PhongBanID;

-- Monthly calendar: 2023-01 .. 2026-05 (Thang = first day of month)
-- This matches work history in this seed (employees start from 01/01/2023),
-- so payroll/work time can be reported for each month/year and reflect position changes.
DROP TEMPORARY TABLE IF EXISTS seed_months;
CREATE TEMPORARY TABLE seed_months (k INT PRIMARY KEY, thang DATE, thangNam VARCHAR(50), payDate DATETIME(6));

-- MySQL clients sometimes choke on "WITH ... INSERT ...". This form is more compatible:
INSERT INTO seed_months (k, thang, thangNam, payDate)
SELECT
  TIMESTAMPDIFF(MONTH, d.thang, DATE('2026-05-01')) AS k,
  d.thang,
  DATE_FORMAT(d.thang, '%m/%Y') AS thangNam,
  CAST(CONCAT(d.thang, ' 09:00:00.000000') AS DATETIME(6)) AS payDate
FROM (
  WITH RECURSIVE m AS (
    SELECT DATE('2023-01-01') AS thang
    UNION ALL
    SELECT DATE_ADD(thang, INTERVAL 1 MONTH) FROM m WHERE thang < DATE('2026-05-01')
  )
  SELECT thang FROM m
) d;

-- Work time (30 employees x number of months in seed_months)
INSERT INTO thoigianlamviec (NhanVienID, SoNgayCong, ThangNam, Thang)
SELECT
  nv.ID,
  20 + ((nv.ID + m.k) % 7) AS SoNgayCong,
  m.thangNam,
  m.thang
FROM nhanvien nv
JOIN seed_months m;

-- Payroll (30*12 = 360), computed from lookup like backend logic,
-- but ChucVuID is taken from work history effective for the month.
-- round((chucvu.LuongCoBan/26)*SoNgayCong) + phucap + khenthuong - khoantru
INSERT INTO luong
(NhanVienID, ChucVuID, ThoiGianLamViecID, LuongCoBanID, PhuCapID, KhenThuongID, KhoanTruID,
 TongThuNhap, NgayThanhToan, PhuongThucThanhToan, TenKhoanTruID, LyDoKhenThuongID, TenPhuCapID)
SELECT
  nv.ID,
  wh.ChucVuID,
  tglv.ID,
  2 AS LuongCoBanID,
  CASE WHEN (nv.ID + m.k) % 5 IN (0,1) THEN 2 WHEN (nv.ID + m.k) % 5 = 2 THEN 1 ELSE 3 END AS PhuCapID,
  CASE WHEN (nv.ID + m.k) % 6 = 0 THEN 1 WHEN (nv.ID + m.k) % 6 = 1 THEN 2 WHEN (nv.ID + m.k) % 6 = 2 THEN 3 ELSE 4 END AS KhenThuongID,
  CASE WHEN (nv.ID + m.k) % 7 = 0 THEN 1 WHEN (nv.ID + m.k) % 7 = 1 THEN 2 WHEN (nv.ID + m.k) % 7 = 2 THEN 3 ELSE 5 END AS KhoanTruID,
  (
    ROUND((cv.LuongCoBan / 26.0) * tglv.SoNgayCong)
    + pc.SoTienPhuCap
    + kt.SoTienKhenThuong
    - tr.SoTien
  ) AS TongThuNhap,
  m.payDate AS NgayThanhToan,
  ELT(1 + ((nv.ID + m.k) % 3), 'MOMO', 'Chuyen khoan', 'The tin dung') AS PhuongThucThanhToan,
  tr.TenKhoanTru AS TenKhoanTruID,
  kt.LyDoKhenThuong AS LyDoKhenThuongID,
  pc.TenPhuCap AS TenPhuCapID
FROM nhanvien nv
JOIN seed_months m
JOIN thoigianlamviec tglv ON tglv.NhanVienID = nv.ID AND tglv.Thang = m.thang
JOIN quatrinhcongtac wh
  ON wh.NhanVienID = nv.ID
 AND wh.TuNgay <= CONCAT(tglv.Thang, ' 23:59:59.000000')
 AND (wh.DenNgay IS NULL OR wh.DenNgay >= CONCAT(tglv.Thang, ' 00:00:00.000000'))
JOIN chucvu cv ON cv.ID = wh.ChucVuID
JOIN phucap pc ON pc.ID = (CASE WHEN (nv.ID + m.k) % 5 IN (0,1) THEN 2 WHEN (nv.ID + m.k) % 5 = 2 THEN 1 ELSE 3 END)
JOIN khenthuong kt ON kt.ID = (CASE WHEN (nv.ID + m.k) % 6 = 0 THEN 1 WHEN (nv.ID + m.k) % 6 = 1 THEN 2 WHEN (nv.ID + m.k) % 6 = 2 THEN 3 ELSE 4 END)
JOIN khoantru tr ON tr.ID = (CASE WHEN (nv.ID + m.k) % 7 = 0 THEN 1 WHEN (nv.ID + m.k) % 7 = 1 THEN 2 WHEN (nv.ID + m.k) % 7 = 2 THEN 3 ELSE 5 END);

-- Normalize payroll to ALWAYS match work history effective position at that month.
-- This makes sure later edits to work history can be re-applied consistently.
UPDATE luong l
JOIN thoigianlamviec t ON t.ID = l.ThoiGianLamViecID
JOIN quatrinhcongtac wh
  ON wh.NhanVienID = l.NhanVienID
 AND wh.TuNgay <= CONCAT(t.Thang, ' 23:59:59.000000')
 AND (wh.DenNgay IS NULL OR wh.DenNgay >= CONCAT(t.Thang, ' 00:00:00.000000'))
JOIN chucvu cv ON cv.ID = wh.ChucVuID
JOIN phucap pc ON pc.ID = l.PhuCapID
JOIN khenthuong kt ON kt.ID = l.KhenThuongID
JOIN khoantru tr ON tr.ID = l.KhoanTruID
SET
  l.ChucVuID = wh.ChucVuID,
  l.TongThuNhap = (
    ROUND((cv.LuongCoBan / 26.0) * t.SoNgayCong)
    + pc.SoTienPhuCap
    + kt.SoTienKhenThuong
    - tr.SoTien
  ),
  l.TenPhuCapID = pc.TenPhuCap,
  l.TenKhoanTruID = tr.TenKhoanTru,
  l.LyDoKhenThuongID = kt.LyDoKhenThuong;

-- Business trips (sparse, but real): ~1 trip per employee every 4 months (0..2 trips)
INSERT INTO congtac (MaCongTac, NhanVienID, NgayBatDau, NgayKetThuc, DiaDiem, MucDich, TrangThai)
SELECT
  d.MaCongTac,
  d.NhanVienID,
  d.NgayBatDau,
  d.NgayKetThuc,
  d.DiaDiem,
  d.MucDich,
  -- Auto status relative to import time:
  -- completed if NgayKetThuc is in the past compared to NOW().
  CASE
    WHEN d.NgayKetThuc < NOW() THEN 1
    ELSE 0
  END AS TrangThai
FROM (
  SELECT
    CONCAT('MCT', LPAD(nv.ID, 4, '0'), '-', m.thangNam) AS MaCongTac,
    nv.ID AS NhanVienID,
    -- Seed around import time so the UI shows both statuses without extra scripts.
    DATE_SUB(NOW(), INTERVAL (2 + ((nv.ID + m.k) % 10)) DAY) AS NgayBatDau,
    CASE
      -- Some trips end in the future => not completed
      WHEN (nv.ID % 6 = 0) THEN DATE_ADD(NOW(), INTERVAL (2 + ((nv.ID + m.k) % 5)) DAY)
      -- Others end "now" (treated as not completed until time moves forward)
      WHEN (nv.ID % 5 = 0) THEN NOW()
      -- The rest end in the past => completed
      ELSE DATE_SUB(NOW(), INTERVAL (1 + ((nv.ID + m.k) % 7)) DAY)
    END AS NgayKetThuc,
    ELT(1 + ((nv.ID + m.k) % 6), 'Hà Nội','TP Hồ Chí Minh','Đà Nẵng','Cần Thơ','Nha Trang','Hải Phòng') AS DiaDiem,
    ELT(1 + ((nv.ID + m.k) % 4), 'Gặp đối tác','Khảo sát','Đào tạo','Hỗ trợ chi nhánh') AS MucDich
  FROM nhanvien nv
  JOIN seed_months m
  WHERE (m.k IN (0,4,8)) AND (nv.ID % 2 = 0)
) d;

-- Minimal migrations history (optional)
CREATE TABLE `__efmigrationshistory` (
  `MigrationId` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ProductVersion` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`MigrationId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO __efmigrationshistory (MigrationId, ProductVersion)
VALUES ('20260519000000_FullSeed30', '8.0.x');

-- =========================
-- 4) REPORT VIEW (salary by month/year per employee with position at that time)
-- =========================

DROP VIEW IF EXISTS v_luong_thang_chucvu;
CREATE VIEW v_luong_thang_chucvu AS
SELECT
  nv.ID AS NhanVienID,
  nv.TenNV AS TenNhanVien,
  t.Thang AS Thang,
  DATE_FORMAT(t.Thang, '%m/%Y') AS ThangNam,
  t.SoNgayCong AS SoNgayCong,
  wh.ChucVuID AS ChucVu_TaiThoiDiem,
  cv.TenChucVu AS TenChucVu_TaiThoiDiem,
  l.ID AS LuongID,
  l.TongThuNhap AS TongThuNhap,
  l.NgayThanhToan AS NgayThanhToan,
  l.PhuongThucThanhToan AS PhuongThucThanhToan
FROM thoigianlamviec t
JOIN nhanvien nv ON nv.ID = t.NhanVienID
JOIN quatrinhcongtac wh
  ON wh.NhanVienID = nv.ID
 AND wh.TuNgay <= CONCAT(t.Thang, ' 23:59:59.000000')
 AND (wh.DenNgay IS NULL OR wh.DenNgay >= CONCAT(t.Thang, ' 00:00:00.000000'))
JOIN chucvu cv ON cv.ID = wh.ChucVuID
LEFT JOIN luong l ON l.ThoiGianLamViecID = t.ID;

-- Example query:
--   SELECT * FROM v_luong_thang_chucvu WHERE YEAR(Thang)=2026 ORDER BY NhanVienID, Thang;

-- =========================
-- 5) EMPLOYEE <-> DEGREES (1-N)
-- =========================
CREATE TABLE IF NOT EXISTS `nhanvien_bangcap` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `NhanVienID` int NOT NULL,
  `BangCapID` int NOT NULL,
  `ChuyenNganh` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `NoiDaoTao` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `NamTotNghiep` int DEFAULT NULL,
  `XepLoai` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `LaBangCapChinh` bit(1) NOT NULL DEFAULT b'0',
  PRIMARY KEY (`ID`),
  KEY `IX_NVBangCap_NhanVienID` (`NhanVienID`),
  KEY `IX_NVBangCap_BangCapID` (`BangCapID`),
  CONSTRAINT `FK_NVBangCap_NhanVien` FOREIGN KEY (`NhanVienID`) REFERENCES `nhanvien` (`ID`) ON DELETE CASCADE,
  CONSTRAINT `FK_NVBangCap_BangCap` FOREIGN KEY (`BangCapID`) REFERENCES `bangcap` (`ID`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Backfill from legacy single degree column NhanVien.BangCapID
INSERT INTO `nhanvien_bangcap` (`NhanVienID`, `BangCapID`, `LaBangCapChinh`)
SELECT nv.`ID`, nv.`BangCapID`, b'1'
FROM `nhanvien` nv
LEFT JOIN `nhanvien_bangcap` nb
  ON nb.`NhanVienID` = nv.`ID`
 AND nb.`BangCapID` = nv.`BangCapID`
WHERE nv.`BangCapID` IS NOT NULL
  AND nb.`ID` IS NULL;

-- =========================
-- 6) PAYROLL ITEMS (1-N: allowances/rewards/deductions)
-- =========================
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
JOIN `phucap` pc ON pc.`ID` = l.`PhuCapID`;

INSERT INTO `luong_chitiet` (`LuongID`, `Loai`, `RefID`, `TenMuc`, `SoTien`)
SELECT l.`ID`, 'KHEN_THUONG', l.`KhenThuongID`, l.`LyDoKhenThuongID`, kt.`SoTienKhenThuong`
FROM `luong` l
JOIN `khenthuong` kt ON kt.`ID` = l.`KhenThuongID`;

INSERT INTO `luong_chitiet` (`LuongID`, `Loai`, `RefID`, `TenMuc`, `SoTien`)
SELECT l.`ID`, 'KHOAN_TRU', l.`KhoanTruID`, l.`TenKhoanTruID`, tr.`SoTien`
FROM `luong` l
JOIN `khoantru` tr ON tr.`ID` = l.`KhoanTruID`;
