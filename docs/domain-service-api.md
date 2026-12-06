# Domain Service API (`domain-service`)

`backend/domain-service` is a Node.js + TypeScript + Express REST API managing `robot_db.db` and orchestrating asynchronous chat turns with `robot-reply-service`.

## Layered Pattern

- **Controllers** (`src/controllers/`): Validate HTTP parameters/bodies and map domain errors to HTTP status codes.
- **Services** (`src/services/`): Manage session lifecycles, assemble context windows, and invoke `IRobotReplyClient` asynchronously.
- **Repositories** (`src/repositories/`): Execute parameterized SQLite queries via `node:sqlite`.

---

## Endpoints

### `GET /api/health`
Reports `domain-service` health, SQLite `robot_db.db` status, and upstream `robot-reply-service` reachability.

**Response (`200 OK`)**:
```json
{
  "status": "ok",
  "service": "domain-service",
  "database": {
    "engine": "sqlite",
    "file": "robot_db.db",
    "path": "/abs/path/to/robot_db.db",
    "connected": true
  },
  "robotReplyService": {
    "reachable": true,
    "url": "http://127.0.0.1:8081",
    "adapter": "gemma",
    "model": "google/gemma-4-E2B-it",
    "fallbackEnabled": true
  },
  "timestamp": "2026-12-06T12:00:00.000Z"
}
```

---

### `GET /api/sessions`
Lists all saved chat sessions ordered by `updated_at DESC`. Supports optional `?q=` search filtering across titles and previews.

**Response (`200 OK`)**:
```json
{
  "sessions": [
    {
      "id": "b6d9f4a8-...",
      "title": "Check today's date",
      "lastMessagePreview": "Today's date is Sunday, December 6, 2026.",
      "messageCount": 2,
      "createdAt": "2026-12-06T11:55:00.000Z",
      "updatedAt": "2026-12-06T11:55:01.000Z"
    }
  ]
}
```

---

### `POST /api/sessions`
Creates a new empty chat session.

**Request Body**:
```json
{
  "title": "New Chat"
}
```

**Response (`201 Created`)**:
```json
{
  "session": {
    "id": "b6d9f4a8-...",
    "title": "New Chat",
    "lastMessagePreview": "",
    "messageCount": 0,
    "createdAt": "2026-12-06T11:55:00.000Z",
    "updatedAt": "2026-12-06T11:55:00.000Z"
  }
}
```

---

### `GET /api/sessions/:sessionId`
Fetches a single session and its chronologically ordered messages.

**Response (`200 OK`)**:
```json
{
  "session": { "id": "...", "title": "...", "messageCount": 2 },
  "messages": [
    {
      "id": "...",
      "sessionId": "...",
      "role": "user",
      "content": "Hello!",
      "modelName": null,
      "status": "completed",
      "latencyMs": null,
      "createdAt": "2026-12-06T11:55:00.000Z"
    }
  ]
}
```

---

### `PATCH /api/sessions/:sessionId`
Renames an existing session.

**Request Body**:
```json
{
  "title": "Campus Navigation Notes"
}
```

---

### `DELETE /api/sessions/:sessionId`
Deletes a session and cascades deletion to all associated `chat_messages`. Returns `204 No Content`.

---

### `POST /api/sessions/:sessionId/messages`
Persists a user prompt in `robot_db.db`, queries recent context turns, awaits `robot-reply-service` asynchronously, stores the assistant response, and returns both turns.

**Request Body**:
```json
{
  "content": "What is the date today?"
}
```

**Response (`201 Created`)**:
```json
{
  "session": { "id": "...", "title": "What is the date today?", "messageCount": 2 },
  "userMessage": { "id": "...", "role": "user", "content": "What is the date today?", "status": "completed" },
  "assistantMessage": {
    "id": "...",
    "role": "assistant",
    "content": "Today's date is Sunday, December 6, 2026.",
    "modelName": "google/gemma-4-E2B-it",
    "status": "completed",
    "latencyMs": 310
  },
  "adapter": "gemma"
}
```

**Error Responses**:
- `400 Bad Request`: Missing or blank `content`.
- `404 Not Found`: Unknown `sessionId`.
- `502 Bad Gateway`: Upstream `robot-reply-service` unavailable when `ROBOT_REPLY_SERVICE_FALLBACK_TO_MOCK=false`.
