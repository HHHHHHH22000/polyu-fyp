# Database Schema (`robot_db.db`)

`backend/domain-service` is the sole owner of the SQLite database file `robot_db.db`. Neither `frontend/user-web` nor `backend/robot-reply-service` communicates with SQLite directly.

## Engine & Connection Pragmas

- **Engine**: SQLite 3 (via Node.js `node:sqlite` `DatabaseSync`)
- **Default File Path**: `backend/domain-service/data/robot_db.db` (override via `DOMAIN_SERVICE_DB_PATH`)
- **Required Pragmas**:
  - `PRAGMA foreign_keys = ON;` — Enforces referential integrity and `ON DELETE CASCADE`.
  - `PRAGMA journal_mode = WAL;` — Enables Write-Ahead Logging for concurrent reads during writes.

---

## Entity-Relationship Diagram

```text
┌────────────────────────────────────────┐
│             chat_sessions              │
├────────────────────────────────────────┤
│ PK  id                    TEXT (UUID)  │
│     title                 TEXT         │
│     last_message_preview  TEXT         │
│     created_at            TEXT (ISO)   │
│     updated_at            TEXT (ISO)   │
└───────────────────┬────────────────────┘
                    │ 1
                    │
                    │ N  (ON DELETE CASCADE)
┌───────────────────▼────────────────────┐
│             chat_messages              │
├────────────────────────────────────────┤
│ PK  id          TEXT (UUID)            │
│ FK  session_id  TEXT                   │
│     role        TEXT ('system'|'user'| │
│                       'assistant')     │
│     content     TEXT                   │
│     model_name  TEXT (nullable)        │
│     status      TEXT ('pending'|       │
│                       'completed'|     │
│                       'failed')        │
│     latency_ms  INTEGER (nullable)     │
│     created_at  TEXT (ISO)             │
└────────────────────────────────────────┘
```

---

## SQLite DDL

```sql
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS chat_sessions (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  last_message_preview TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('system', 'user', 'assistant')),
  content TEXT NOT NULL,
  model_name TEXT,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  latency_ms INTEGER,
  created_at TEXT NOT NULL,
  FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_chat_sessions_updated_at
  ON chat_sessions (updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_chat_messages_session_created
  ON chat_messages (session_id, created_at ASC);
```

---

## Table Specifications

### `chat_sessions`

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | UUID v4 identifying the conversation thread. |
| `title` | `TEXT` | `NOT NULL` | Display title (auto-summarized from first prompt or user-renamed). |
| `last_message_preview` | `TEXT` | `NOT NULL DEFAULT ''` | Truncated preview of the latest reply or prompt. |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC timestamp when the session was created. |
| `updated_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC timestamp updated on every message or rename. |

### `chat_messages`

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `TEXT` | `PRIMARY KEY` | UUID v4 identifying the individual message turn. |
| `session_id` | `TEXT` | `NOT NULL`, `FOREIGN KEY -> chat_sessions(id) ON DELETE CASCADE` | Owning session identifier. |
| `role` | `TEXT` | `NOT NULL`, `CHECK (role IN ('system', 'user', 'assistant'))` | Chat role matching Gemma chat template roles. |
| `content` | `TEXT` | `NOT NULL` | Plain text or markdown message body (or error text when `failed`). |
| `model_name` | `TEXT` | Nullable | Identifier of the model that generated the assistant turn (e.g. `google/gemma-4-E2B-it`). |
| `status` | `TEXT` | `NOT NULL DEFAULT 'completed'`, `CHECK` | Turn lifecycle state: `pending`, `completed`, or `failed`. |
| `latency_ms` | `INTEGER` | Nullable | End-to-end inference duration reported by `robot-reply-service`. |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC timestamp preserving turn ordering. |

---

## Key Query Patterns

1. **Sidebar Session List (with message counts)**:
   Joins `chat_sessions` with `chat_messages` grouped by `s.id` and ordered by `s.updated_at DESC`.
2. **Full Session History (`GET /api/sessions/:sessionId`)**:
   Reads all rows for `session_id` ordered by `created_at ASC, rowid ASC`.
3. **Context Window Retrieval for `robot-reply-service`**:
   Selects the latest `N` rows (`ROBOT_REPLY_SERVICE_CONTEXT_LIMIT`, default `20`) where `status = 'completed'` ordered `DESC`, then re-sorts `ASC` chronologically so `robot-reply-service` receives coherent multi-turn context without exceeding token budgets.
