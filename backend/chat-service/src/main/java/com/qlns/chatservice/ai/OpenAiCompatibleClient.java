package com.qlns.chatservice.ai;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

@Component
public class OpenAiCompatibleClient {
  private static final Logger log = LoggerFactory.getLogger(OpenAiCompatibleClient.class);
  private final AiProperties props;
  private final WebClient webClient;

  public OpenAiCompatibleClient(AiProperties props) {
    this.props = props;
    this.webClient = WebClient.builder()
        .baseUrl(props.getBaseUrl())
        .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
        .build();
  }

  public String chatCompletion(String systemPrompt, List<Message> messages) {
    if (props.getEnabled() == null || !props.getEnabled()) {
      log.info("AI status=DISABLED");
      return "AI_DISABLED";
    }
    if (props.getApiKey() == null || props.getApiKey().isBlank()) {
      log.warn("AI status=MISCONFIGURED reason=EMPTY_API_KEY");
      return "AI chưa được cấu hình (thiếu app.ai.apiKey).";
    }

    Map<String, Object> body = Map.of(
        "model", props.getModel(),
        "messages", buildMessages(systemPrompt, messages),
        "temperature", 0.2
    );

    try {
      log.info(
          "AI request provider=openai-compatible baseUrl={} model={} historySize={}",
          props.getBaseUrl(),
          props.getModel(),
          messages == null ? 0 : messages.size()
      );
      Map resp = webClient.post()
          .uri("/v1/chat/completions")
          .header(HttpHeaders.AUTHORIZATION, "Bearer " + props.getApiKey())
          .bodyValue(body)
          .retrieve()
          .bodyToMono(Map.class)
          .timeout(Duration.ofMillis(props.getTimeoutMs() == null ? 20000 : props.getTimeoutMs()))
          .block();

      if (resp == null) {
        log.warn("AI status=EMPTY_RESPONSE");
        return "AI không phản hồi.";
      }
      Object choices = resp.get("choices");
      if (!(choices instanceof List)) return "AI trả về dữ liệu không hợp lệ.";
      if (((List) choices).isEmpty()) return "AI không có câu trả lời.";
      Object first = ((List) choices).get(0);
      if (!(first instanceof Map)) return "AI trả về dữ liệu không hợp lệ.";
      Object msg = ((Map) first).get("message");
      if (!(msg instanceof Map)) return "AI trả về dữ liệu không hợp lệ.";
      Object content = ((Map) msg).get("content");
      if (content == null) {
        log.warn("AI status=EMPTY_CONTENT");
        return "AI không có nội dung.";
      }
      log.info("AI status=OK");
      return String.valueOf(content);
    } catch (WebClientResponseException e) {
      log.warn("AI status=HTTP_ERROR code={} body={}", e.getRawStatusCode(), safe(e.getResponseBodyAsString()));
      return "AI lỗi HTTP " + e.getRawStatusCode() + ": " + safe(e.getResponseBodyAsString());
    } catch (Exception e) {
      log.warn("AI status=ERROR type={}", e.getClass().getSimpleName());
      return "AI lỗi: " + e.getClass().getSimpleName();
    }
  }

  private static List<Map<String, String>> buildMessages(String systemPrompt, List<Message> messages) {
    java.util.ArrayList<Map<String, String>> out = new java.util.ArrayList<>();
    if (systemPrompt != null && !systemPrompt.isBlank()) {
      out.add(Map.of("role", "system", "content", systemPrompt));
    }
    for (Message m : messages) {
      out.add(Map.of("role", m.role, "content", m.content));
    }
    return out;
  }

  private static String safe(String s) {
    if (s == null) return "";
    return s.length() > 500 ? s.substring(0, 500) : s;
  }

  public static class Message {
    public final String role;
    public final String content;

    public Message(String role, String content) {
      this.role = role;
      this.content = content;
    }
  }
}
