package com.qlns.chatservice.chat;

import java.time.LocalDateTime;
import java.util.List;
import java.util.ArrayList;
import java.util.stream.Collectors;
import javax.validation.Valid;
import javax.validation.constraints.NotBlank;
import javax.validation.constraints.NotNull;
import javax.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping
public class ChatController {
  private final ChatService chat;

  public ChatController(ChatService chat) {
    this.chat = chat;
  }

  @GetMapping("/threads")
  public List<ThreadDto> listThreads(Authentication auth) {
    Integer owner = parseNhanVienId(auth);
    return chat.listThreads(owner).stream().map(ThreadDto::fromEntity).collect(Collectors.toList());
  }

  @PostMapping("/threads")
  public ResponseEntity<ThreadDto> createThread(Authentication auth, @Valid @RequestBody CreateThreadRequest req) {
    Integer owner = parseNhanVienId(auth);
    ChatThreadEntity t = chat.createThread(owner, req.title);
    return ResponseEntity.status(HttpStatus.CREATED).body(ThreadDto.fromEntity(t));
  }

  @DeleteMapping("/threads/{id}")
  public ResponseEntity<?> deleteThread(Authentication auth, @PathVariable("id") Integer threadId) {
    Integer owner = parseNhanVienId(auth);
    chat.deleteThread(threadId, owner);
    return ResponseEntity.noContent().build();
  }

  @GetMapping("/threads/{id}/messages")
  public List<MessageDto> listMessages(Authentication auth, @PathVariable("id") Integer threadId) {
    Integer owner = parseNhanVienId(auth);
    return chat.listMessages(threadId, owner).stream().map(MessageDto::fromEntity).collect(Collectors.toList());
  }

  @PostMapping("/threads/{id}/messages")
  public ResponseEntity<MessageDto> sendMessage(Authentication auth, @PathVariable("id") Integer threadId, @Valid @RequestBody SendMessageRequest req) {
    Integer owner = parseNhanVienId(auth);
    String userId = auth == null ? "" : String.valueOf(auth.getPrincipal());
    String role = auth == null || auth.getAuthorities() == null || auth.getAuthorities().isEmpty()
        ? ""
        : auth.getAuthorities().iterator().next().getAuthority().replace("ROLE_", "");
    ChatMessageEntity assistant = chat.askAi(threadId, owner, userId, role, req.content);
    return ResponseEntity.status(HttpStatus.CREATED).body(MessageDto.fromEntity(assistant));
  }

  private static Integer parseNhanVienId(Authentication auth) {
    if (auth == null || auth.getCredentials() == null) {
      throw new IllegalStateException("Missing authentication");
    }
    try {
      return Integer.valueOf(String.valueOf(auth.getCredentials()));
    } catch (NumberFormatException e) {
      throw new IllegalStateException("Invalid X-NhanVien-Id");
    }
  }

  public static class CreateThreadRequest {
    @NotBlank
    @Size(max = 255)
    public String title;
  }

  public static class SendMessageRequest {
    @NotNull
    @NotBlank
    @Size(max = 5000)
    public String content;
  }

  public static class ThreadDto {
    public Integer id;
    public Integer ownerNhanVienId;
    public String title;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;

    public static ThreadDto fromEntity(ChatThreadEntity t) {
      ThreadDto d = new ThreadDto();
      d.id = t.getId();
      d.ownerNhanVienId = t.getOwnerNhanVienId();
      d.title = t.getTitle();
      d.createdAt = t.getCreatedAt();
      d.updatedAt = t.getUpdatedAt();
      return d;
    }
  }

  public static class MessageDto {
    public Integer id;
    public Integer threadId;
    public String sender;
    public String content;
    public LocalDateTime createdAt;
    public List<String> suggestions;
    public ChatResponseMeta responseMeta;

    public static MessageDto fromEntity(ChatMessageEntity m) {
      MessageDto d = new MessageDto();
      d.id = m.getId();
      d.threadId = m.getThreadId();
      d.sender = m.getSender();
      d.content = m.getContent();
      d.createdAt = m.getCreatedAt();
      d.suggestions = m.getSuggestions() == null ? new ArrayList<>() : m.getSuggestions();
      d.responseMeta = m.getResponseMeta();
      return d;
    }
  }
}
