package com.qlns.chatservice.chat;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, Integer> {
  List<ChatMessageEntity> findByThreadIdOrderByIdAsc(Integer threadId);
  long countByThreadId(Integer threadId);
}

