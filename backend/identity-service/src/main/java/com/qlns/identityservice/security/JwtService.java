package com.qlns.identityservice.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.Map;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
  private final JwtProperties props;

  public JwtService(JwtProperties props) {
    this.props = props;
  }

  public String generateAccessToken(Integer userId, Integer nhanVienId, String username, String role) {
    Instant now = Instant.now();
    Instant exp = now.plus(props.getAccessTokenMinutes(), ChronoUnit.MINUTES);

    SecretKey key = Keys.hmacShaKeyFor(props.getSecret().getBytes(StandardCharsets.UTF_8));

    return Jwts.builder()
        .setSubject(String.valueOf(userId))
        .setIssuedAt(Date.from(now))
        .setExpiration(Date.from(exp))
        .addClaims(Map.of(
            "username", username,
            "nhanVienId", nhanVienId,
            "role", role
        ))
        .signWith(key, SignatureAlgorithm.HS256)
        .compact();
  }
}

