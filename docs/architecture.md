# System Architecture

The PolyU FYP Conversational Robot Platform follows a strict three-tier architecture separating browser presentation, domain persistence, and stateless AI model inference.

---

## High-Level Topology

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│                     frontend/user-web (Vite + React + PWA)                   │
│  - React Router: /, /chat/:sessionId, /status                                │
│  - Service Worker + Manifest (vite-plugin-pwa)                               │
│  - Consumes only domain-service REST endpoints (/api/*)                      │
└───────────────────────────────┬──────────────────────────────────────────────┘
                                │ HTTP / JSON
                                ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│                 backend/domain-service (Node.js + TS + Express)              │
│                                                                              │
│  ┌──────────────────────┐   ┌──────────────────────┐   ┌──────────────────┐  │
│  │     Controllers      │──▶│       Services       │──▶│   Repositories   │  │
│  │  HTTP Validation &   │   │  Context Assembly &  │   │  Parameterized   │  │
│  │  Status Mapping      │   │  Async Proxy Client  │   │  SQLite Queries  │  │
│  └──────────────────────┘   └──────────┬───────────┘   └────────┬─────────┘  │
└────────────────────────────────────────┼────────────────────────┼────────────┘
                                         │                        │
                      Async HTTP POST    │                        ▼
                      /api/v1/reply      │           ┌─────────────────────────┐
                      (Ordered Context)  │           │   SQLite: robot_db.db   │
                                         │           │   - chat_sessions       │
                                         │           │   - chat_messages       │
                                         │           └─────────────────────────┘
                                         ▼
┌──────────────────────────────────────────────────────────────────────────────┐
│             backend/robot-reply-service (Python + Flask :8081)               │
│                                                                              │
│  ┌──────────────────────┐   ┌─────────────────────────────────────────────┐  │
│  │   Flask Blueprint    │──▶│          IReplyModel (Interface)            │  │
│  │  /health             │   └──────────────┬──────────────────┬───────────┘  │
│  │  /api/v1/models      │                  │                  │              │
│  │  /api/v1/reply       │                  ▼                  ▼              │
│  └──────────────────────┘   ┌───────────────────┐  ┌──────────────────────┐  │
│                             │ LocalGemmaAdapter │  │   MockReplyAdapter   │  │
│  Zero DB Communication      │ gemma-4-E4B-it    │  │   Dev/Preview Stub   │  │
│                             └───────────────────┘  └──────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Service Responsibilities

### 1. `frontend/user-web` (Client Presentation Layer)
- Built with Vite, TypeScript, React, `react-router-dom`, Tailwind CSS, and `vite-plugin-pwa`.
- Renders the multi-session workspace UI, handles optimistic turn rendering, offline detection, and PWA installation.
- Never stores secrets or communicates directly with SQLite or `robot-reply-service`.

### 2. `backend/domain-service` (Persistence & Orchestration Layer)
- Built with Node.js, TypeScript, Express, and `node:sqlite`.
- Organized strictly into:
  - **Controllers** (`healthController`, `sessionController`, `chatController`): HTTP request parsing, input validation, and status code mapping.
  - **Services** (`sessionService`, `chatService`, `robotReplyClient`): Business logic, context window construction, and async calls to `robot-reply-service`.
  - **Repositories** (`database`, `sessionRepository`, `messageRepository`): Parameterized SQLite reads/writes against `robot_db.db`.

### 3. `backend/robot-reply-service` (Stateless AI Proxy Layer)
- Built with Python and Flask listening on port `8081`.
- Maintains zero database connections; receives ordered context messages per request and returns generated text.
- Uses `IReplyModel` (`ABC`) to decouple Flask routes (`reply_controller.py`) and `ReplyService` from the underlying model runtime:
  - `LocalGemmaAdapter`: Loads local Hugging Face weights from `backend/robot-reply-service/src/resources/gemma-4-E4B-it/`.
  - `MockReplyAdapter`: Switchable fallback adapter when running without local weights.

---

## Runtime & Port Mapping

| Component | Local Development Port | AI Studio Preview |
| :--- | :--- | :--- |
| `frontend/user-web` | `5173` (Vite proxy `/api` → `3000`) | Mounted at `3000` via `server.ts` |
| `backend/domain-service` | `3000` | Mounted at `3000` via `server.ts` |
| `backend/robot-reply-service` | `8081` (Flask) | Optional upstream (`ROBOT_REPLY_SERVICE_FALLBACK_TO_MOCK=true`) |
