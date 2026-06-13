package com.qlns.hrmservice.ai;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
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
public class OpenAiCompatibleDocumentClient {
  private static final Logger log = LoggerFactory.getLogger(OpenAiCompatibleDocumentClient.class);

  private final AiProperties props;
  private final WebClient webClient;

  public OpenAiCompatibleDocumentClient(AiProperties props) {
    this.props = props;
    this.webClient = WebClient.builder()
        .baseUrl(props.getBaseUrl())
        .defaultHeader(HttpHeaders.CONTENT_TYPE, MediaType.APPLICATION_JSON_VALUE)
        .build();
  }

  public AiResult extractEmployeePreview(String systemPrompt, String prompt, String plainText) {
    if (props.getEnabled() == null || !props.getEnabled()) {
      return AiResult.disabled("AI document preview is disabled.");
    }
    if (props.getApiKey() == null || props.getApiKey().isBlank()) {
      return AiResult.disabled("AI document preview is not configured.");
    }
    String model = blankToNull(props.getModel());
    if (model == null) {
      return AiResult.error("AI model is missing.");
    }
    List<Map<String, Object>> content = new ArrayList<>();
    content.add(Map.of("type", "text", "text", prompt + "\n\nNOI_DUNG_HO_SO:\n" + safeText(plainText)));
    return chat(model, systemPrompt, content);
  }

  public AiResult extractEmployeePreviewFromImage(String systemPrompt, String prompt, String mimeType, byte[] fileBytes) {
    List<ImagePayload> images = new ArrayList<>();
    images.add(new ImagePayload(mimeType, fileBytes));
    return extractEmployeePreviewFromImages(systemPrompt, prompt, images);
  }

  public AiResult extractEmployeePreviewFromImages(String systemPrompt, String prompt, List<ImagePayload> images) {
    if (props.getEnabled() == null || !props.getEnabled()) {
      return AiResult.disabled("AI document preview is disabled.");
    }
    if (props.getApiKey() == null || props.getApiKey().isBlank()) {
      return AiResult.disabled("AI document preview is not configured.");
    }
    String model = blankToNull(props.getVisionModel());
    if (model == null) {
      model = blankToNull(props.getModel());
    }
    if (model == null) {
      return AiResult.error("AI vision model is missing.");
    }
    if (images == null || images.isEmpty()) {
      return AiResult.error("No images to parse.");
    }
    List<Map<String, Object>> content = new ArrayList<>();
    content.add(Map.of("type", "text", "text", prompt));
    for (ImagePayload image : images) {
      String dataUrl = "data:" + image.mimeType + ";base64," + Base64.getEncoder().encodeToString(image.fileBytes);
      content.add(Map.of("type", "image_url", "image_url", Map.of("url", dataUrl)));
    }
    return chat(model, systemPrompt, content);
  }

  private AiResult chat(String model, String systemPrompt, List<Map<String, Object>> userContent) {
    List<Map<String, Object>> messages = new ArrayList<>();
    if (systemPrompt != null && !systemPrompt.isBlank()) {
      messages.add(Map.of("role", "system", "content", systemPrompt));
    }
    messages.add(Map.of("role", "user", "content", userContent));

    Map<String, Object> body = new LinkedHashMap<>();
    body.put("model", model);
    body.put("messages", messages);
    body.put("temperature", 0.1);
    body.put("response_format", Map.of("type", "json_object"));

    try {
      Map resp = webClient.post()
          .uri("/v1/chat/completions")
          .header(HttpHeaders.AUTHORIZATION, "Bearer " + props.getApiKey())
          .bodyValue(body)
          .retrieve()
          .bodyToMono(Map.class)
          .timeout(Duration.ofMillis(props.getTimeoutMs() == null ? 20000 : props.getTimeoutMs()))
          .block();

      if (resp == null) {
        return AiResult.error("AI returned an empty response.");
      }
      Object choices = resp.get("choices");
      if (!(choices instanceof List) || ((List<?>) choices).isEmpty()) {
        return AiResult.error("AI returned no choices.");
      }
      Object first = ((List<?>) choices).get(0);
      if (!(first instanceof Map)) {
        return AiResult.error("AI returned an invalid payload.");
      }
      Object message = ((Map<?, ?>) first).get("message");
      if (!(message instanceof Map)) {
        return AiResult.error("AI returned an invalid message.");
      }
      Object content = ((Map<?, ?>) message).get("content");
      if (content == null) {
        return AiResult.error("AI returned empty content.");
      }
      return AiResult.ok(String.valueOf(content));
    } catch (WebClientResponseException e) {
      log.warn("Employee document preview AI HTTP error code={} body={}", e.getRawStatusCode(), safeError(e.getResponseBodyAsString()));
      return AiResult.error("AI HTTP " + e.getRawStatusCode() + ": " + safeError(e.getResponseBodyAsString()));
    } catch (Exception e) {
      log.warn("Employee document preview AI error type={}", e.getClass().getSimpleName());
      return AiResult.error("AI error: " + e.getClass().getSimpleName());
    }
  }

  private static String safeText(String plainText) {
    if (plainText == null || plainText.isBlank()) return "(trong)";
    byte[] bytes = plainText.getBytes(StandardCharsets.UTF_8);
    if (bytes.length <= 12000) return plainText;
    return new String(bytes, 0, 12000, StandardCharsets.UTF_8);
  }

  private static String blankToNull(String value) {
    return value == null || value.isBlank() ? null : value.trim();
  }

  private static String safeError(String value) {
    if (value == null) return "";
    return value.length() > 500 ? value.substring(0, 500) : value;
  }

  public static class AiResult {
    private final boolean success;
    private final boolean disabled;
    private final String content;
    private final String message;

    private AiResult(boolean success, boolean disabled, String content, String message) {
      this.success = success;
      this.disabled = disabled;
      this.content = content;
      this.message = message;
    }

    public static AiResult ok(String content) {
      return new AiResult(true, false, content, null);
    }

    public static AiResult disabled(String message) {
      return new AiResult(false, true, null, message);
    }

    public static AiResult error(String message) {
      return new AiResult(false, false, null, message);
    }

    public boolean isSuccess() {
      return success;
    }

    public boolean isDisabled() {
      return disabled;
    }

    public String getContent() {
      return content;
    }

    public String getMessage() {
      return message;
    }
  }

  public static class ImagePayload {
    public final String mimeType;
    public final byte[] fileBytes;

    public ImagePayload(String mimeType, byte[] fileBytes) {
      this.mimeType = mimeType == null || mimeType.isBlank() ? "image/png" : mimeType;
      this.fileBytes = fileBytes;
    }
  }
}
