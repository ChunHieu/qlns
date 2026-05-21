package com.qlns.chatservice.chat;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatThreadRepository extends JpaRepository<ChatThreadEntity, Integer> {
  List<ChatThreadEntity> findByOwnerNhanVienIdOrderByUpdatedAtDesc(Integer ownerNhanVienId);
}

