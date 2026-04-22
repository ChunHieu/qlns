## Backend (Java 11 + Maven) - chạy local

### Modules
- `discovery-server` (Eureka - 8761)
- `api-gateway` (8787)
- `identity-service` (9001)
- `hrm-service` (9002)

### Run order
1) `discovery-server`
2) `api-gateway`
3) `identity-service`
4) `hrm-service`

### Test nhanh qua Gateway
Terminal : mvn spring-boot:run
hoặc :
Nếu bạn chỉ bấm Run trong IntelliJ
  File → Project Structure → Project
  Project SDK: chọn JDK 11 (hoặc 17 tùy project)
  Project language level: 11
  Settings → Build Tools → Maven
  JDK for importer: chọn JDK 11
  JDK for runner: chọn JDK 11

  Tạo Run config riêng cho từng service:
  Run → Edit Configurations… → + → Spring Boot
  Tạo lần lượt: discovery-server, api-gateway, identity-service, hrm-service
  Mỗi config chọn đúng Main class của module tương ứng
  Tạo cấu hình chạy chung:
  Run → Edit Configurations… → + → Compound

  Add các cấu hình ở trên vào Compound

  Bấm Run là IntelliJ sẽ mở nhiều tab console và chạy cùng lúc

  Thứ tự: để ổn định, bạn cho discovery-server đứng trước. (Gateway + 2 service có thể start sau.)

#Thứ tự start (chuẩn)
  discovery-server
  api-gateway
  identity-service
  hrm-service
- `GET http://localhost:8787/identity/ping`
- `GET http://localhost:8787/hrm/ping`

## Frontend (React)
- Folder: `frontend/`
- Chạy:
  - `npm install`
  - `npm run dev`
- Mặc định gọi API qua `VITE_API_BASE_URL` (xem `frontend/.env.example`)


