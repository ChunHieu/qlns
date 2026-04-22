## Backend (Java 11 + Maven) - chạy local

### Modules
- `config-server` (8888)
- `discovery-server` (Eureka - 8761)
- `api-gateway` (8080)
- `identity-service` (9001)
- `hrm-service` (9002)

### Run order
1) `config-server`
2) `discovery-server`
3) `api-gateway`
4) `identity-service`
5) `hrm-service`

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
  Tạo lần lượt: config-server, discovery-server, api-gateway, identity-service, hrm-service
  Mỗi config chọn đúng Main class của module tương ứng
  Tạo cấu hình chạy chung:
  Run → Edit Configurations… → + → Compound

  Add 5 cấu hình ở trên vào Compound

  Bấm Run là IntelliJ sẽ mở 5 tab console và chạy cùng lúc

  Thứ tự: để ổn định, bạn cho config-server + discovery-server đứng trước. (Gateway + 2 service có thể start sau; nếu start cùng lúc mà fail do chưa thấy config/eureka thì cứ bấm rerun 2 service đó.)

#Thứ tự start (chuẩn)
  config-server
  discovery-server
  api-gateway
  identity-service
  hrm-service
- `GET http://localhost:8080/identity/ping`
- `GET http://localhost:8080/hrm/ping`

## Frontend (React)
- Folder: `frontend/`
- Chạy:
  - `npm install`
  - `npm run dev`
- Mặc định gọi API qua `VITE_API_BASE_URL` (xem `frontend/.env.example`)


