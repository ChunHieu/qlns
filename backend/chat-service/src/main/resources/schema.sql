CREATE TABLE IF NOT EXISTS `chat_thread` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `OwnerNhanVienID` int NOT NULL,
  `Title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `CreatedAt` datetime(6) NOT NULL,
  `UpdatedAt` datetime(6) NOT NULL,
  PRIMARY KEY (`ID`),
  KEY `IX_ChatThread_OwnerNhanVienID` (`OwnerNhanVienID`),
  CONSTRAINT `FK_ChatThread_NhanVien_OwnerNhanVienID` FOREIGN KEY (`OwnerNhanVienID`) REFERENCES `nhanvien` (`ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `chat_message` (
  `ID` int NOT NULL AUTO_INCREMENT,
  `ThreadID` int NOT NULL,
  `Sender` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `Content` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `CreatedAt` datetime(6) NOT NULL,
  PRIMARY KEY (`ID`),
  KEY `IX_ChatMessage_ThreadID` (`ThreadID`),
  CONSTRAINT `FK_ChatMessage_Thread_ThreadID` FOREIGN KEY (`ThreadID`) REFERENCES `chat_thread` (`ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

