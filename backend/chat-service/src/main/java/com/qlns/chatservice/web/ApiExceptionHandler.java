package com.qlns.chatservice.web;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class ApiExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

  @ExceptionHandler(NotFoundException.class)
  public ResponseEntity<?> handleNotFound(NotFoundException e) {
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse(e.getMessage()));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  public ResponseEntity<?> handleValidation(MethodArgumentNotValidException e) {
    return ResponseEntity.badRequest().body(new ErrorResponse("Du lieu khong hop le"));
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<?> handleAny(Exception e) {
    log.error("Unhandled chat-service exception", e);
    return ResponseEntity.status(500).body(new ErrorResponse("Loi he thong"));
  }

  public static class ErrorResponse {
    public final String message;
    public ErrorResponse(String message) { this.message = message; }
    public String getMessage() { return message; }
  }
}