package com.qlns.chatservice.security;

import java.io.IOException;
import java.util.List;
import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class GatewayHeaderAuthFilter extends OncePerRequestFilter {
  @Override
  protected void doFilterInternal(
      HttpServletRequest request,
      HttpServletResponse response,
      FilterChain filterChain
  ) throws ServletException, IOException {

    String path = request.getRequestURI();
    if (isPublic(path, request.getMethod())) {
      filterChain.doFilter(request, response);
      return;
    }

    String userId = request.getHeader("X-User-Id");
    String role = request.getHeader("X-Role");
    String nhanVienId = request.getHeader("X-NhanVien-Id");

    if (userId == null || userId.isBlank()) {
      response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
      return;
    }

    String granted = role == null || role.isBlank() ? "ROLE_USER" : ("ROLE_" + role.trim().toUpperCase());
    UsernamePasswordAuthenticationToken auth =
        new UsernamePasswordAuthenticationToken(userId, nhanVienId, List.of(new SimpleGrantedAuthority(granted)));
    SecurityContextHolder.getContext().setAuthentication(auth);

    filterChain.doFilter(request, response);
  }

  private boolean isPublic(String path, String method) {
    if (path == null) return true;
    if (path.startsWith("/actuator")) return true;
    if (path.equals("/ping")) return true;
    return HttpMethod.OPTIONS.matches(method);
  }
}

