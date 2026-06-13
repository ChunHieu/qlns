package com.qlns.chatservice.policy;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.InputStream;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

@Component
public class PolicyKnowledgeAssistant {
  private final ObjectMapper om;
  private final List<PolicyEntry> entries;

  public PolicyKnowledgeAssistant(ObjectMapper om) {
    this.om = om;
    this.entries = loadEntries();
  }

  public Optional<PolicyAnswer> answer(String userMessage) {
    String normalized = normalize(userMessage);
    if (normalized.isBlank()) {
      return Optional.empty();
    }

    PolicyEntry best = null;
    int bestScore = 0;
    boolean explicitPolicyQuery = containsAny(
        normalized,
        "chinh sach",
        "quy dinh",
        "quy trinh",
        "huong dan",
        "lam sao",
        "nhu the nao",
        "co duoc",
        "duoc khong",
        "ho tro"
    );

    for (PolicyEntry entry : entries) {
      int score = score(normalized, entry);
      if (score > bestScore) {
        best = entry;
        bestScore = score;
      }
    }

    if (best == null) {
      return Optional.empty();
    }
    if (bestScore < 4) {
      return Optional.empty();
    }
    if (!explicitPolicyQuery && bestScore < 7) {
      return Optional.empty();
    }
    return Optional.of(new PolicyAnswer(best.id, best.title, best.answer, best.suggestions == null ? List.of() : best.suggestions));
  }

  private List<PolicyEntry> loadEntries() {
    try {
      ClassPathResource resource = new ClassPathResource("policy-kb.json");
      try (InputStream in = resource.getInputStream()) {
        List<PolicyEntry> loaded = om.readValue(in, new TypeReference<List<PolicyEntry>>() {});
        return loaded == null ? List.of() : loaded;
      }
    } catch (Exception e) {
      return List.of();
    }
  }

  private static int score(String normalizedQuery, PolicyEntry entry) {
    if (entry == null || entry.keywords == null || entry.keywords.isEmpty()) {
      return 0;
    }
    int score = 0;
    for (String keyword : entry.keywords) {
      String normalizedKeyword = normalize(keyword);
      if (normalizedKeyword.isBlank()) {
        continue;
      }
      if (normalizedQuery.contains(normalizedKeyword)) {
        score += normalizedKeyword.length() >= 8 ? 3 : 2;
      } else {
        for (String token : splitWords(normalizedKeyword)) {
          if (token.length() >= 4 && normalizedQuery.contains(token)) {
            score += 1;
          }
        }
      }
    }
    return score;
  }

  private static List<String> splitWords(String value) {
    String[] tokens = value.split("\\s+");
    List<String> out = new ArrayList<>();
    for (String token : tokens) {
      if (!token.isBlank()) {
        out.add(token);
      }
    }
    return out;
  }

  private static boolean containsAny(String normalizedLower, String... needles) {
    for (String needle : needles) {
      if (normalizedLower.contains(needle)) {
        return true;
      }
    }
    return false;
  }

  private static String normalize(String value) {
    String normalized = value == null ? "" : value.toLowerCase().trim();
    normalized = Normalizer.normalize(normalized, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
    normalized = normalized.replace('\u0111', 'd');
    return normalized;
  }

  public static final class PolicyAnswer {
    public final String id;
    public final String title;
    public final String answer;
    public final List<String> suggestions;

    public PolicyAnswer(String id, String title, String answer, List<String> suggestions) {
      this.id = id;
      this.title = title;
      this.answer = answer;
      this.suggestions = suggestions;
    }
  }

  public static final class PolicyEntry {
    public String id;
    public String title;
    public List<String> keywords;
    public String answer;
    public List<String> suggestions;
  }
}
