-- Converted from SQL Server -> MySQL
-- Target: MySQL 8.x (InnoDB, utf8mb4)

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS `QLNS` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `QLNS`;

DROP TABLE IF EXISTS `__EFMigrationsHistory`;
DROP TABLE IF EXISTS `CongTac`;
DROP TABLE IF EXISTS `HopDong`;
DROP TABLE IF EXISTS `Luong`;
DROP TABLE IF EXISTS `LuongCoBan`;
DROP TABLE IF EXISTS `NguoiDung`;
DROP TABLE IF EXISTS `NhanVien`;
DROP TABLE IF EXISTS `ThoiGianLamViec`;
DROP TABLE IF EXISTS `BangCap`;
DROP TABLE IF EXISTS `ChucVu`;
DROP TABLE IF EXISTS `ChuyenMon`;
DROP TABLE IF EXISTS `DanToc`;
DROP TABLE IF EXISTS `KhoanTru`;
DROP TABLE IF EXISTS `PhuCap`;
DROP TABLE IF EXISTS `PhongBan`;
DROP TABLE IF EXISTS `QuocTich`;
DROP TABLE IF EXISTS `TonGiao`;
DROP TABLE IF EXISTS `TrinhDo`;
DROP TABLE IF EXISTS `KhenThuong`;

CREATE TABLE `__EFMigrationsHistory` (
  `MigrationId` varchar(150) NOT NULL,
  `ProductVersion` varchar(32) NOT NULL,
  PRIMARY KEY (`MigrationId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `BangCap` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaBangCap` longtext NOT NULL,
  `TenBangCap` varchar(100) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `ChucVu` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaChucVu` longtext NOT NULL,
  `TenChucVu` varchar(100) NOT NULL,
  `LuongCoBan` int NOT NULL,
  `MoTa` longtext NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `ChuyenMon` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaChuyenMon` longtext NOT NULL,
  `TenChuyenMon` varchar(100) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `DanToc` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaDanToc` longtext NOT NULL,
  `TenDanToc` varchar(100) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `HopDong` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaHopDong` longtext NOT NULL,
  `NhanVienID` int NOT NULL,
  `NgayVaoLam` datetime(6) NOT NULL,
  `NgayKetThuc` datetime(6) NOT NULL,
  `MoTa` longtext NULL,
  `NgayKy` datetime(6) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `KhenThuong` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaKhenThuong` longtext NOT NULL,
  `LyDoKhenThuong` varchar(100) NOT NULL,
  `SoTienKhenThuong` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `KhoanTru` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaKhoanTru` longtext NOT NULL,
  `TenKhoanTru` varchar(100) NOT NULL,
  `SoTien` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `PhongBan` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaPhongBan` longtext NOT NULL,
  `TenPhongBan` varchar(100) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `PhuCap` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `TenPhuCap` varchar(100) NOT NULL,
  `SoTienPhuCap` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `QuocTich` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaQuocTich` longtext NOT NULL,
  `TenQuocTich` varchar(100) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `TonGiao` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaTonGiao` longtext NOT NULL,
  `TenTonGiao` varchar(100) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `TrinhDo` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaTrinhDo` longtext NOT NULL,
  `TenTrinhDo` varchar(100) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `NhanVien` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaNV` varchar(100) NOT NULL,
  `TenNV` varchar(100) NOT NULL,
  `HinhAnh` varchar(255) NULL,
  `NgaySinh` datetime(6) NOT NULL,
  `NoiSinh` varchar(255) NOT NULL,
  `GioiTinh` varchar(10) NOT NULL,
  `DanTocID` int NOT NULL,
  `Email` varchar(255) NOT NULL,
  `SDT` varchar(20) NOT NULL,
  `CCCD` varchar(20) NOT NULL,
  `NgayCap` datetime(6) NOT NULL,
  `NoiCap` varchar(255) NOT NULL,
  `DiaChi` varchar(255) NOT NULL,
  `TrinhDoID` int NOT NULL,
  `PhongBanID` int NOT NULL,
  `ChucVuID` int NOT NULL,
  `BangCapID` int NOT NULL,
  `ChuyenMonID` int NOT NULL,
  `QuocTichID` int NOT NULL,
  `TonGiaoID` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `CongTac` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `MaCongTac` longtext NOT NULL,
  `NhanVienID` int NOT NULL,
  `NgayBatDau` datetime(6) NOT NULL,
  `NgayKetThuc` datetime(6) NOT NULL,
  `DiaDiem` longtext NOT NULL,
  `MucDich` longtext NOT NULL,
  `TrangThai` tinyint(1) NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `ThoiGianLamViec` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `NhanVienID` int NOT NULL,
  `SoNgayCong` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `NguoiDung` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `NhanVienID` int NOT NULL,
  `EmailID` longtext NULL,
  `SDTID` longtext NULL,
  `DiaChiID` longtext NULL,
  `TenDangNhap` varchar(50) NOT NULL,
  `MatKhau` varchar(255) NOT NULL,
  `Quyen` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `LuongCoBan` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `TenLuongCoBan` varchar(100) NOT NULL,
  `SoTien` int NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `Luong` (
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
  `PhuongThucThanhToan` varchar(100) NOT NULL,
  `TenKhoanTruID` longtext NOT NULL,
  `LyDoKhenThuongID` longtext NOT NULL,
  `TenPhuCapID` longtext NOT NULL,
  PRIMARY KEY (`ID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data
INSERT INTO `__EFMigrationsHistory` (`MigrationId`, `ProductVersion`)
VALUES ('20240421123208_KhoiTaoCSDL', '6.0.28');

INSERT INTO `BangCap` (`ID`, `MaBangCap`, `TenBangCap`) VALUES
  (1, 'MBC0001', 'Cử nhân kinh doanh'),
  (2, 'MBC0002', 'Kỹ sư công nghệ thông tin'),
  (6, 'MBC0003', 'Kỹ sư công nghệ phần mềm'),
  (7, 'MBC0004', 'Cử nhân khoa học xã hội'),
  (8, 'MBC0005', 'Bằng thạc sĩ'),
  (9, 'MBC0006', 'Bằng tiến sĩ'),
  (10, 'MBC0007', 'Cử nhân kinh tế'),
  (11, 'MBC0008', 'Không');

INSERT INTO `ChucVu` (`ID`, `MaChucVu`, `TenChucVu`, `LuongCoBan`, `MoTa`) VALUES
  (1, 'MCV0001', 'Giám đốc', 15000000, '<p>Giám đốc</p>'),
  (2, 'MCV0002', 'Nhân viên văn phòng', 7500000, '<p>Nhân viên văn phòng</p>'),
  (5, 'MBC0003', 'Quản lý', 10500000, '<p>Quản lý nhân sự</p><p>&nbsp;</p>'),
  (6, 'MBC0004', 'Kế toán', 9250000, '<p>Kế toán</p>'),
  (8, 'MBC0005', 'Trưởng phòng', 9500000, '<p>Trưởng các phòng ban</p>');

INSERT INTO `ChuyenMon` (`ID`, `MaChuyenMon`, `TenChuyenMon`) VALUES
  (1, 'MCM0001', 'Tài chính và kế toán'),
  (2, 'MCM0002', 'Lập trình và phát triển phần mềm'),
  (4, 'MCM0003', 'Marketing và quảng cáo'),
  (5, 'MCM0004', 'Quản lý dự án'),
  (6, 'MCM0005', 'Phân tích dữ liệu'),
  (7, 'MCM0006', 'Quản lý sản phẩm'),
  (8, 'MCM0007', 'Quản lý chuỗi cung ứng và logistics'),
  (9, 'MCM0008', 'Tư vấn và dịch vụ khách hàng'),
  (10, 'MCM0009', 'Thiết kế trải nghiệm người dùng'),
  (11, 'MCM0010', 'An toàn thông tin và bảo mật mạng'),
  (12, 'MCM0011', 'Kỹ thuật phần mềm'),
  (13, 'MCM0012', 'Quản lý hệ thống và quản trị mạng'),
  (14, 'MCM0013', 'Luật và pháp lý'),
  (15, 'MCM0014', 'Y tế và chăm sóc sức khỏe'),
  (16, 'MCM0015', 'Kiến trúc và xây dựng');

INSERT INTO `CongTac` (`ID`, `MaCongTac`, `NhanVienID`, `NgayBatDau`, `NgayKetThuc`, `DiaDiem`, `MucDich`, `TrangThai`) VALUES
  (1, 'MCT0001', 3, '2024-04-02 00:00:00.000000', '2024-04-05 00:00:00.000000', 'Thành phố Hồ Chí Minh', 'Khảo sát', 0),
  (2, 'MCT0002', 3, '2024-04-30 00:00:00.000000', '2024-05-03 00:00:00.000000', 'Hà Nội', 'Gặp đối tác', 0),
  (7, 'MCT0005', 7, '2024-05-02 00:00:00.000000', '2024-05-04 00:00:00.000000', 'Châu Đốc, An Giang', 'Ký hợp đồng với khách hàng', 0),
  (8, 'MCT0006', 8, '2024-04-30 00:00:00.000000', '2024-05-02 00:00:00.000000', 'Thành phố Hồ Chí Minh', 'Gặp đối tác', 0),
  (10, 'MCT0007', 8, '2024-05-10 00:00:00.000000', '2024-05-15 00:00:00.000000', 'Thành phố Hồ Chí Minh', 'Gặp đối tác', 0);

INSERT INTO `DanToc` (`ID`, `MaDanToc`, `TenDanToc`) VALUES
  (1, 'MDT0001', 'Kinh'),
  (2, 'MDT0002', 'Khơ-me'),
  (4, 'MDT0003', 'Tày'),
  (5, 'MDT0004', 'Mường'),
  (6, 'MDT0005', 'Nùng'),
  (7, 'MDT0006', 'Dao'),
  (8, 'MDT0007', 'Thái'),
  (9, 'MDT0008', 'Ê Đê'),
  (10, 'MDT0009', 'Chăm'),
  (11, 'MDT0010', 'Gia Rai'),
  (12, 'MDT0011', 'Khơ Mú'),
  (13, 'MDT0012', 'Ba Na'),
  (14, 'MDT0013', 'Xơ Đăng'),
  (15, 'MDT0014', 'Hà Nhì'),
  (16, 'MDT0015', 'Brâu');

INSERT INTO `HopDong` (`ID`, `MaHopDong`, `NhanVienID`, `NgayVaoLam`, `NgayKetThuc`, `MoTa`, `NgayKy`) VALUES
  (1, 'MHD0001', 1, '2022-02-02 14:27:00.000000', '2028-10-16 14:27:00.000000', '<p>Ký hợp đồng làm việc</p>', '2022-02-02 14:27:00.000000'),
  (4, 'MHD0002', 7, '2024-05-16 14:26:00.000000', '2027-06-16 14:26:00.000000', '<p>Hợp đồng làm việc</p>', '2024-05-16 14:26:00.000000'),
  (5, 'MHD0003', 8, '2024-05-16 14:26:00.000000', '2026-11-16 14:26:00.000000', '<p>Hợp đồng làm việc</p>', '2024-05-16 14:26:00.000000'),
  (6, 'MHD0004', 3, '2024-04-30 14:26:00.000000', '2026-12-16 14:26:00.000000', '<p>Hợp đồng làm việc</p>', '2024-04-30 14:27:00.000000'),
  (7, 'MHD0005', 9, '2023-04-16 14:28:00.000000', '2026-10-16 14:28:00.000000', '<p>Hợp đồng làm việc</p>', '2023-04-16 14:28:00.000000');

INSERT INTO `KhenThuong` (`ID`, `MaKhenThuong`, `LyDoKhenThuong`, `SoTienKhenThuong`) VALUES
  (1, 'MKT0001', 'Siêng năng trong công việc', 700000),
  (2, 'MKT0002', 'Vượt KPI trong tháng qua', 600000),
  (3, 'MKT0003', 'Siêng năng, chăm chỉ', 750000),
  (6, 'MKT0004', 'Không', 0);

INSERT INTO `KhoanTru` (`ID`, `MaKhoanTru`, `TenKhoanTru`, `SoTien`) VALUES
  (7, 'MKTR0001', 'Nghỉ phép 1 ngày', 300000),
  (8, 'MKTR0002', 'Đi trễ 2 ngày', 400000),
  (9, 'MKTR0003', 'Nghỉ phép 2 ngày ', 600000),
  (10, 'MKTR0004', 'Các loại bảo hiểm (xã hội, y tế, tai nạn lao động) (cả năm)', 1150000),
  (11, 'MKTR0005', 'Các loại bảo hiểm (xã hội, y tế, tai nạn lao động) (theo tháng)', 95000),
  (12, 'MKTR0006', 'Không ', 0);

INSERT INTO `LuongCoBan` (`ID`, `TenLuongCoBan`, `SoTien`) VALUES
  (1, 'Lương cơ bản mức 1', 0),
  (2, 'Lương cơ bản mức 2', 0),
  (5, 'Lương cơ bản mức 5', 0);

INSERT INTO `Luong` (`ID`, `NhanVienID`, `ChucVuID`, `ThoiGianLamViecID`, `LuongCoBanID`, `PhuCapID`, `KhenThuongID`, `KhoanTruID`, `TongThuNhap`, `NgayThanhToan`, `PhuongThucThanhToan`, `TenKhoanTruID`, `LyDoKhenThuongID`, `TenPhuCapID`) VALUES
  (8, 3, 2, 1, 2, 1, 1, 10, 9322727, '2024-05-03 14:56:00.000000', 'MOMO', 'Các loại bảo hiểm (xã hội, y tế, tai nạn lao động) (cả năm)', 'Siêng năng trong công việc', 'Bảo hiểm y tế'),
  (9, 3, 2, 1, 2, 2, 3, 11, 11177727, '2024-06-06 14:57:00.000000', 'Thẻ tín dụng', 'Các loại bảo hiểm (xã hội, y tế, tai nạn lao động) (theo tháng)', 'Siêng năng, chăm chỉ', 'Phụ cấp hàng tháng (ăn trưa, di chuyển, phát sinh)'),
  (10, 7, 2, 3, 2, 2, 3, 8, 9850000, '2024-05-01 15:44:00.000000', 'MOMO', 'Đi trễ 2 ngày', 'Siêng năng, chăm chỉ', 'Phụ cấp hàng tháng (ăn trưa, di chuyển, phát sinh)'),
  (11, 8, 5, 4, 5, 2, 2, 10, 12904545, '2024-05-01 15:44:00.000000', 'Thẻ tín dụng', 'Các loại bảo hiểm (xã hội, y tế, tai nạn lao động) (cả năm)', 'Vượt KPI trong tháng qua', 'Phụ cấp hàng tháng (ăn trưa, di chuyển, phát sinh)'),
  (13, 8, 5, 4, 5, 2, 1, 10, 13004545, '2024-05-08 09:27:00.000000', 'MOMO', 'Các loại bảo hiểm (xã hội, y tế, tai nạn lao động) (cả năm)', 'Siêng năng trong công việc', 'Phụ cấp hàng tháng (ăn trưa, di chuyển, phát sinh)'),
  (14, 9, 1, 5, 1, 1, 2, 9, 18977272, '2024-05-16 14:29:00.000000', 'MOMO', 'Nghỉ phép 2 ngày ', 'Vượt KPI trong tháng qua', 'Bảo hiểm y tế');

INSERT INTO `NguoiDung` (`ID`, `NhanVienID`, `EmailID`, `SDTID`, `DiaChiID`, `TenDangNhap`, `MatKhau`, `Quyen`) VALUES
  (3, 3, 'vanan@gmail.com', '0947310314', 'Quận 1, Thành phố Hồ Chí Minh', 'Nguyễn Văn An', '$2a$11$4qmJN5ow2ajPn58JdlwJLeviARbbDO7LdgDX26tSky0tv7FnVujd.', 0),
  (6, 7, 'thaihoangmail.com', '0947123123', 'Mỹ Hòa Hưng, Long Xuyên, An giang', 'Nguyễn Thái Hoàng', '$2a$11$/nyDRGwD2lNuMzCmDzo7zOYvS0BrGtgLYE8SOmlo/0lAzJ9j49AUS', 0),
  (7, 8, 'kimhuong@gmail.com', '0947312333', 'Rạch Giá, Kiêng Giang', 'Trần Thị Kim Hương', '$2a$11$l5fXBp7urv2Qfrr8imAtXeO8cJwQeJo3.Ji2e25yvUcFkE.C6b6Gm', 2),
  (8, 1, 'admin@gmail.com', '0947310324', 'An Giang', 'Nguyễn Trọng Lễ', '$2a$11$jdH1Yb2NHogMKUIND3aDH..LWB3xY.KC1RnRt5wrSR6zxTKmCKNmi', 1);

INSERT INTO `NhanVien` (`ID`, `MaNV`, `TenNV`, `HinhAnh`, `NgaySinh`, `NoiSinh`, `GioiTinh`, `DanTocID`, `Email`, `SDT`, `CCCD`, `NgayCap`, `NoiCap`, `DiaChi`, `TrinhDoID`, `PhongBanID`, `ChucVuID`, `BangCapID`, `ChuyenMonID`, `QuocTichID`, `TonGiaoID`) VALUES
  (1, 'MNV0001', 'Nguyễn Trọng Lễ', 'nguyen-trong-le.jpg', '2002-04-11 11:11:00.000000', 'An Giang', 'Nam', 1, 'admin@gmail.com', '0947310324', '089202015244', '2024-05-01 16:19:00.000000', 'Cục Cảnh sát đăng ký quản lý cư trú và dữ liệu Quốc gia về dân cư', 'An Giang', 1, 1, 5, 2, 2, 3, 1),
  (3, 'MNV0002', 'Nguyễn Văn An', 'nguyen-van-an.jpg', '2000-06-16 14:01:00.000000', 'Thành phố Hồ Chí Minh', 'Nam', 1, 'vanan@gmail.com', '0947310314', '089202015000', '2024-05-16 14:01:00.000000', 'Cục Cảnh sát đăng ký quản lý cư trú và dữ liệu Quốc gia về dân cư', 'Quận 1, Thành phố Hồ Chí Minh', 1, 1, 2, 2, 2, 3, 1),
  (7, 'MNV0003', 'Nguyễn Thái Hoàng', 'nguyen-thai-hoang.jpg', '2000-06-16 14:01:00.000000', 'An Giang', 'Nam', 1, 'tienman@gmail.com', '0947123123', '089202123123', '2024-05-16 14:01:00.000000', 'Cục Cảnh sát đăng ký quản lý cư trú và dữ liệu Quốc gia về dân cư', 'Mỹ Hòa Hưng, Long Xuyên, An giang', 1, 11, 2, 2, 2, 3, 1),
  (8, 'MNV0004', 'Trần Thị Kim Hương', 'tran-thi-kim-huong.jpg', '2002-06-16 14:01:00.000000', 'Kiêng Giang', 'Nữ', 1, 'kimhuong@gmail.com', '0947312333', '089202256652', '2024-05-16 14:02:00.000000', 'Cục Cảnh sát đăng ký quản lý cư trú và dữ liệu Quốc gia về dân cư', 'Rạch Giá, Kiêng Giang', 1, 11, 5, 2, 5, 3, 2),
  (9, 'MNV0005', 'Thái Hoàng Sơn', 'thai-hoang-son.jpg', '1995-06-16 14:05:00.000000', 'Thành phố Hồ Chí Minh', 'Nam', 1, 'hoangson@gmail.com', '0947312333', '089202254444', '2024-05-16 14:05:00.000000', 'Cục Cảnh sát đăng ký quản lý cư trú và dữ liệu Quốc gia về dân cư', 'Quận 2, Thành phố Hồ Chí Minh', 6, 8, 1, 6, 2, 3, 1);

INSERT INTO `PhongBan` (`ID`, `MaPhongBan`, `TenPhongBan`) VALUES
  (1, 'MPB0001', 'Phòng kế hoạch'),
  (8, 'MPB0002', 'Phòng giám đốc'),
  (9, 'MPB0003', 'Phòng nhân sự'),
  (10, 'MPB0004', 'Phòng kỹ thuật'),
  (11, 'MPB0005', 'Phòng IT'),
  (12, 'MPB0006', 'Phòng hỗ trợ khách hàng'),
  (13, 'MPB0007', 'Phòng tài chính'),
  (14, 'MPB0008', 'Phòng quản lý dự án'),
  (15, 'MPB0009', 'Phòng tiếp thị'),
  (16, 'MPB0010', 'Phòng hành chính');

INSERT INTO `PhuCap` (`ID`, `TenPhuCap`, `SoTienPhuCap`) VALUES
  (1, 'Bảo hiểm y tế', 1250000),
  (2, 'Phụ cấp hàng tháng (ăn trưa, di chuyển, phát sinh)', 2000000),
  (3, 'Không', 0);

INSERT INTO `QuocTich` (`ID`, `MaQuocTich`, `TenQuocTich`) VALUES
  (3, 'MQT0001', 'Việt Nam');

INSERT INTO `ThoiGianLamViec` (`ID`, `NhanVienID`, `SoNgayCong`) VALUES
  (1, 3, 25),
  (3, 7, 22),
  (4, 8, 24),
  (5, 9, 26);

INSERT INTO `TonGiao` (`ID`, `MaTonGiao`, `TenTonGiao`) VALUES
  (1, 'MTG0001', 'Đạo Phật'),
  (2, 'MTG0002', 'Đạo Thiên chúa'),
  (4, 'MTG0003', 'Đạo Cao đài'),
  (5, 'MTG0004', 'Công giáo'),
  (6, 'MTG0005', 'Đạo Hòa hảo'),
  (7, 'MTG0006', 'Không');

INSERT INTO `TrinhDo` (`ID`, `MaTrinhDo`, `TenTrinhDo`) VALUES
  (1, 'MTD0001', 'Đại học'),
  (4, 'MTD0002', 'Cao đẳng'),
  (5, 'MTD0003', 'Thạc sĩ'),
  (6, 'MTD0004', 'Tiến sĩ'),
  (7, 'MTD0005', 'Trung học phổ thông'),
  (8, 'MTD0006', 'Trung học cơ sở'),
  (9, 'MTD0007', 'Chứng chỉ nghề nghiệp'),
  (10, 'MTD0008', 'Chứng chỉ ngôn ngữ'),
  (11, 'MTD0009', 'Chứng chỉ kỹ năng mềm'),
  (12, 'MTD0010', 'Không');

-- Indexes
CREATE INDEX `IX_CongTac_NhanVienID` ON `CongTac` (`NhanVienID`);
CREATE INDEX `IX_HopDong_NhanVienID` ON `HopDong` (`NhanVienID`);
CREATE INDEX `IX_Luong_ChucVuID` ON `Luong` (`ChucVuID`);
CREATE INDEX `IX_Luong_KhenThuongID` ON `Luong` (`KhenThuongID`);
CREATE INDEX `IX_Luong_KhoanTruID` ON `Luong` (`KhoanTruID`);
CREATE INDEX `IX_Luong_NhanVienID` ON `Luong` (`NhanVienID`);
CREATE INDEX `IX_Luong_PhuCapID` ON `Luong` (`PhuCapID`);
CREATE INDEX `IX_Luong_ThoiGianLamViecID` ON `Luong` (`ThoiGianLamViecID`);
CREATE INDEX `IX_Luong_LuongCoBanID` ON `Luong` (`LuongCoBanID`);
CREATE INDEX `IX_NguoiDung_NhanVienID` ON `NguoiDung` (`NhanVienID`);
CREATE INDEX `IX_NhanVien_BangCapID` ON `NhanVien` (`BangCapID`);
CREATE INDEX `IX_NhanVien_ChucVuID` ON `NhanVien` (`ChucVuID`);
CREATE INDEX `IX_NhanVien_ChuyenMonID` ON `NhanVien` (`ChuyenMonID`);
CREATE INDEX `IX_NhanVien_DanTocID` ON `NhanVien` (`DanTocID`);
CREATE INDEX `IX_NhanVien_PhongBanID` ON `NhanVien` (`PhongBanID`);
CREATE INDEX `IX_NhanVien_QuocTichID` ON `NhanVien` (`QuocTichID`);
CREATE INDEX `IX_NhanVien_TonGiaoID` ON `NhanVien` (`TonGiaoID`);
CREATE INDEX `IX_NhanVien_TrinhDoID` ON `NhanVien` (`TrinhDoID`);
CREATE INDEX `IX_ThoiGianLamViec_NhanVienID` ON `ThoiGianLamViec` (`NhanVienID`);

-- Foreign keys
ALTER TABLE `CongTac`
  ADD CONSTRAINT `FK_CongTac_NhanVien_NhanVienID`
  FOREIGN KEY (`NhanVienID`) REFERENCES `NhanVien` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `HopDong`
  ADD CONSTRAINT `FK_HopDong_NhanVien_NhanVienID`
  FOREIGN KEY (`NhanVienID`) REFERENCES `NhanVien` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `Luong`
  ADD CONSTRAINT `FK_Luong_ChucVu_ChucVuID`
  FOREIGN KEY (`ChucVuID`) REFERENCES `ChucVu` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `Luong`
  ADD CONSTRAINT `FK_Luong_KhenThuong_KhenThuongID`
  FOREIGN KEY (`KhenThuongID`) REFERENCES `KhenThuong` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `Luong`
  ADD CONSTRAINT `FK_Luong_KhoanTru_KhoanTruID`
  FOREIGN KEY (`KhoanTruID`) REFERENCES `KhoanTru` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `Luong`
  ADD CONSTRAINT `FK_Luong_NhanVien_NhanVienID`
  FOREIGN KEY (`NhanVienID`) REFERENCES `NhanVien` (`ID`);

ALTER TABLE `Luong`
  ADD CONSTRAINT `FK_Luong_PhuCap_PhuCapID`
  FOREIGN KEY (`PhuCapID`) REFERENCES `PhuCap` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `Luong`
  ADD CONSTRAINT `FK_Luong_ThoiGianLamViec_ThoiGianLamViecID`
  FOREIGN KEY (`ThoiGianLamViecID`) REFERENCES `ThoiGianLamViec` (`ID`);

ALTER TABLE `Luong`
  ADD CONSTRAINT `FK_Luong_LuongCoBan_LuongCoBanID`
  FOREIGN KEY (`LuongCoBanID`) REFERENCES `LuongCoBan` (`ID`);

ALTER TABLE `NguoiDung`
  ADD CONSTRAINT `FK_NguoiDung_NhanVien_NhanVienID`
  FOREIGN KEY (`NhanVienID`) REFERENCES `NhanVien` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `NhanVien`
  ADD CONSTRAINT `FK_NhanVien_BangCap_BangCapID`
  FOREIGN KEY (`BangCapID`) REFERENCES `BangCap` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `NhanVien`
  ADD CONSTRAINT `FK_NhanVien_ChucVu_ChucVuID`
  FOREIGN KEY (`ChucVuID`) REFERENCES `ChucVu` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `NhanVien`
  ADD CONSTRAINT `FK_NhanVien_ChuyenMon_ChuyenMonID`
  FOREIGN KEY (`ChuyenMonID`) REFERENCES `ChuyenMon` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `NhanVien`
  ADD CONSTRAINT `FK_NhanVien_DanToc_DanTocID`
  FOREIGN KEY (`DanTocID`) REFERENCES `DanToc` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `NhanVien`
  ADD CONSTRAINT `FK_NhanVien_PhongBan_PhongBanID`
  FOREIGN KEY (`PhongBanID`) REFERENCES `PhongBan` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `NhanVien`
  ADD CONSTRAINT `FK_NhanVien_QuocTich_QuocTichID`
  FOREIGN KEY (`QuocTichID`) REFERENCES `QuocTich` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `NhanVien`
  ADD CONSTRAINT `FK_NhanVien_TonGiao_TonGiaoID`
  FOREIGN KEY (`TonGiaoID`) REFERENCES `TonGiao` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `NhanVien`
  ADD CONSTRAINT `FK_NhanVien_TrinhDo_TrinhDoID`
  FOREIGN KEY (`TrinhDoID`) REFERENCES `TrinhDo` (`ID`)
  ON DELETE CASCADE;

ALTER TABLE `ThoiGianLamViec`
  ADD CONSTRAINT `FK_ThoiGianLamViec_NhanVien_NhanVienID`
  FOREIGN KEY (`NhanVienID`) REFERENCES `NhanVien` (`ID`)
  ON DELETE CASCADE;

SET FOREIGN_KEY_CHECKS = 1;

