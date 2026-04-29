# LiveCode Platform

A real-time collaborative code editor with a fully interactive terminal — like Google Docs meets a VS Code terminal.

![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.5-brightgreen) ![React](https://img.shields.io/badge/React-18-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Docker](https://img.shields.io/badge/Docker-ready-informational)

**Live Demo:** [https://livecoding-frontend.vercel.app](https://livecoding-frontend.vercel.app)

---

## What is this?

LiveCode lets multiple developers share a room, write code together in real time, and run it — with a fully interactive terminal that works exactly like a local VS Code terminal. Your program can print prompts, read user input line by line, and respond — no pre-collecting inputs, no workarounds.

---

## Features

- **Real-time collaboration** — multiple users edit the same code simultaneously via WebSocket
- **Interactive terminal** — program prints prompts, you type input, it reads — exactly like VS Code
- **6 languages** — Python, JavaScript, C++, C, Java, Go
- **JWT authentication** — secure register/login with token blacklisting on logout
- **Room system** — create a room, share the Room ID, others join instantly
- **Real-time chat** — built-in chat panel inside every room
- **Read-only lock** — host can lock the editor for all participants
- **Redis rate limiting** — execution endpoint protected per user

---

## Tech Stack

### Backend
| | |
|---|---|
| Runtime | Java 17 + Spring Boot 3.5 |
| Real-time | Spring WebSocket (TextWebSocketHandler) |
| Auth | Spring Security + JJWT (HS512) + BCrypt |
| Database | PostgreSQL + Flyway migrations |
| Cache | Redis (rate limiting + token blacklist) |
| Execution | ProcessBuilder — spawns real compiler/interpreter processes |

### Frontend
| | |
|---|---|
| Framework | React 18 + TypeScript |
| State | Redux Toolkit |
| Editor | Monaco Editor (VS Code engine) |
| Terminal | xterm.js (real terminal emulator) |
| Build | Vite |

### Infrastructure
| | |
|---|---|
| Containerization | Docker + Docker Compose |
| Reverse Proxy | Nginx |
| Backend Hosting | Render (Docker) |
| Frontend Hosting | Vercel |

---

## How the Interactive Terminal Works

Most online judges are "one-shot" — you submit code + all inputs at once, get output back. This platform is different:

1. User clicks **Run**
2. Backend compiles the code (`g++`, `javac`, etc.) then spawns the binary/interpreter as a real OS process via `ProcessBuilder`
3. The process's stdout streams to the browser terminal in real time
4. Every keystroke in the browser terminal is sent via WebSocket directly to the process's stdin pipe
5. The process reads input, responds, reads more — a true interactive session

```
▶ Running cpp...
Enter the size of array: 5          ← program printed this, you type
Enter the elements: 1 2 3 4 5       ← program printed this, you type
Sum = 15                             ← program output
✓ Exited with code 0
```

---

## Project Structure

```
LiveCodingPlatform/
├── backend/                             Spring Boot application
│   ├── src/main/java/com/vornics/live_coding_platform/
│   │   ├── controller/                  REST endpoints (auth, rooms, execution)
│   │   ├── websocket/
│   │   │   ├── WebSocketHandler.java    Real-time code collaboration
│   │   │   ├── TerminalHandler.java     Interactive terminal (ProcessBuilder)
│   │   │   └── WebSocketConfig.java
│   │   ├── security/                    JWT filter + token provider
│   │   ├── service/                     Business logic
│   │   ├── model/                       JPA entities (User, Room)
│   │   ├── dto/                         Request/Response DTOs
│   │   ├── execution/                   Judge0 service (fallback)
│   │   ├── redis/                       Rate limiting
│   │   └── repository/                  JPA repositories
│   ├── src/main/resources/
│   │   ├── application.properties       All config via environment variables
│   │   └── db/migration/                Flyway SQL migrations (V1, V2)
│   ├── Dockerfile                       Multi-stage: builds JAR, installs g++/python3/node/go/java
│   └── pom.xml
│
├── frontend/                            React + TypeScript SPA
│   ├── src/
│   │   ├── components/
│   │   │   ├── TerminalPanel.tsx        xterm.js terminal — streams keystrokes via WebSocket
│   │   │   ├── EditorPanel.tsx          Monaco editor with live sync
│   │   │   ├── ChatPanel.tsx            Real-time room chat
│   │   │   ├── Header.tsx               Run button, room info, font controls
│   │   │   └── ParticipantsList.tsx     Live participants with colors
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx            Two-column auth page
│   │   │   ├── DashboardPage.tsx        Create / join rooms
│   │   │   └── EditorPage.tsx           Main editor + terminal + chat layout
│   │   ├── store/                       Redux slices (auth, editor, room, chat, execution)
│   │   ├── services/                    Axios API service + WebSocket service
│   │   └── styles/                      CSS design system (dark theme)
│   ├── vercel.json                      SPA routing rewrites
│   └── vite.config.ts
│
├── docker/                              Docker + Nginx configs
│   ├── docker-compose.yml               Local dev (all services)
│   ├── docker-compose.prod.yml          Production compose
│   ├── nginx.conf                       Local nginx
│   ├── nginx.prod.conf                  Production nginx with SSL
│   ├── Dockerfile.backend               (legacy)
│   └── Dockerfile.frontend              (legacy)
│
└── database/
    ├── migrations/                      SQL schema files
    └── seed_data.sql
```

---

## Local Development

### Prerequisites
- Docker + Docker Compose
- Node.js 18+
- Java 17+
- Maven 3.9+

### Option 1 — Docker Compose (recommended)

```bash
git clone https://github.com/hellstar-lab/LIVECODINGPLATFORM.git
cd LIVECODINGPLATFORM

docker compose -f docker/docker-compose.yml up --build
```

- Frontend: http://localhost:3005
- Backend API: http://localhost:8081

### Option 2 — Run services individually

**Backend:**
```bash
cd backend

# Start PostgreSQL + Redis first (or use Docker)
docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=live_coding postgres:15
docker run -d -p 6379:6379 redis:7

mvn spring-boot:run
# Runs on http://localhost:8080
```

**Frontend:**
```bash
cd frontend
npm install

# Create local env file
cat > .env.local << EOF
VITE_API_URL=http://localhost:8080
VITE_WS_URL=ws://localhost:8080
EOF

npm run dev
# Runs on http://localhost:5173
```

---

## Environment Variables

### Backend

| Variable | Description | Default |
|---|---|---|
| `DB_URL` | PostgreSQL JDBC URL | `jdbc:postgresql://localhost:5432/live_coding` |
| `DB_USERNAME` | Database username | `postgres` |
| `DB_PASSWORD` | Database password | `postgres` |
| `REDIS_HOST` | Redis host | `localhost` |
| `REDIS_PORT` | Redis port | `6379` |
| `REDIS_PASSWORD` | Redis password | _(empty)_ |
| `JWT_SECRET` | HS512 secret — **min 64 chars** | _(insecure default — change in prod)_ |
| `JWT_EXPIRATION` | Token expiry in ms | `86400000` (24h) |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins | `http://localhost:3000,...` |

Generate a secure JWT secret:
```bash
openssl rand -hex 64
```

### Frontend

| Variable | Description | Example |
|---|---|---|
| `VITE_API_URL` | Backend REST base URL | `https://livecodingbackend.onrender.com` |
| `VITE_WS_URL` | Backend WebSocket base URL | `wss://livecodingbackend.onrender.com` |

---

## Deployment

### Backend → Render

1. Create a new **Web Service** on [Render](https://render.com)
2. Connect the backend repository
3. Set **Runtime** to `Docker`
4. Add environment variables (see table above)
5. Render builds the Dockerfile which installs `g++`, `gcc`, `python3`, `node`, `go`, and `java` into the image — enabling real interactive execution

### Frontend → Vercel

1. Import the frontend repository on [Vercel](https://vercel.com)
2. Framework preset: **Vite**
3. Add environment variables:
   ```
   VITE_API_URL=https://livecodingbackend.onrender.com
   VITE_WS_URL=wss://livecodingbackend.onrender.com
   ```
4. `vercel.json` handles SPA routing — no extra config needed

---

## API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | No | Register new account |
| `POST` | `/api/auth/login` | No | Login, returns JWT |
| `POST` | `/api/auth/logout` | Yes | Invalidate token |
| `POST` | `/api/rooms` | Yes | Create a room |
| `GET` | `/api/rooms/{id}` | Yes | Get room details |
| `POST` | `/api/rooms/join` | Yes | Join room by ID |
| `GET` | `/actuator/health` | No | Health check |
| `WS` | `/ws/room/{id}?token=` | JWT | Real-time collaboration |
| `WS` | `/ws/terminal?token=` | JWT | Interactive code execution |

### WebSocket Message Protocol

**Collaboration (`/ws/room/{id}`):**
```json
{ "type": "code-change", "payload": "...code..." }
{ "type": "chat-message", "payload": { "text": "hello" } }
{ "type": "execute-code", "payload": { "code": "...", "language": "python" } }
```

**Terminal (`/ws/terminal`):**
```json
// Client → Server
{ "type": "start", "code": "...", "language": "cpp" }
{ "type": "input", "data": "5\n" }

// Server → Client
{ "type": "output", "data": "Enter size: " }
{ "type": "done", "exitCode": 0 }
```

---

## Supported Languages

| Language | Compiler/Runtime | Notes |
|---|---|---|
| Python | `python3 -u` | `-u` forces unbuffered output |
| JavaScript | `node` | Node.js |
| C++ | `g++` → binary | Compiled before execution |
| C | `gcc` → binary | Compiled before execution |
| Java | `javac` → `java` | Class name extracted from code |
| Go | `go run` | Direct execution |

---

## Security

| Area | Implementation |
|---|---|
| Authentication | JWT (HS512), BCrypt passwords |
| Token invalidation | Redis blacklist on logout |
| WebSocket auth | JWT validated on connection — rejects unauthenticated sockets |
| CORS | Explicit allowlist via `ALLOWED_ORIGINS` env var |
| Rate limiting | Redis sliding window per user |
| Security headers | HSTS, X-Frame-Options, X-Content-Type-Options, CSP |

---

## License

MIT — feel free to fork, use, and build on this.
