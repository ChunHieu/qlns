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
- `GET http://localhost:8080/identity/ping`
- `GET http://localhost:8080/hrm/ping`

## Frontend (React)
- Folder: `frontend/`
- Chạy:
  - `npm install`
  - `npm run dev`
- Mặc định gọi API qua `VITE_API_BASE_URL` (xem `frontend/.env.example`)

