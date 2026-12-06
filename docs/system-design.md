# System Design

This document details the runtime data flow, asynchronous orchestration, context-window management, failure handling, and architectural trade-offs across the platform.

---

## End-to-End Chat Request Sequence

```text
user-web                  domain-service                 robot_db.db           robot-reply-service
   │                            │                             │                         │
   │  POST /api/sessions/:id/   │                             │                         │
   │       messages             │                             │                         │
   ├───────────────────────────▶│                             │                         │
   │                            │ 1. Verify session exists    │                         │
   │                            ├────────────────────────────▶│                         │
   │                            │◀────────────────────────────┤                         │
   │                            │                             │                         │
   │                            │ 2. INSERT user message      │                         │
   │                            │    (status = 'completed')   │                         │
   │                            ├────────────────────────────▶│                         │
   │                            │                             │                         │
   │                            │ 3. SELECT last N completed  │                         │
   │                            │    messages (context)       │                         │
   │                            ├────────────────────────────▶│                         │
   │                            │◀────────────────────────────┤                         │
   │                            │                             │                         │
   │                            │ 4. INSERT assistant row     │                         │
   │                            │    (status = 'pending')     │                         │
   │                            ├────────────────────────────▶│                         │
   │                            │                             │                         │
   │                            │ 5. Async POST /api/v1/reply (context array)           │
   │                            ├──────────────────────────────────────────────────────▶│
   │                            │                             │   apply_chat_template   │
   │                            │                             │   & IReplyModel.generate│
   │                            │ 6. 200 { reply, model, latencyMs }                    │
   │                            │◀──────────────────────────────────────────────────────┤
   │                            │                             │                         │
   │                            │ 7. UPDATE assistant row     │                         │
   │                            │    (status = 'completed')   │                         │
   │                            │    + touch session preview  │                         │
   │                            ├────────────────────────────▶│                         │
   │                            │                             │                         │
   │  201 { session,            │                             │                         │
   │    userMessage,            │                             │                         │
   │    assistantMessage }      │                             │                         │
   │◀───────────────────────────┤                             │                         │
```

---

## Key Design Mechanisms

### 1. Context Window Assembly
- `robot-reply-service` is stateless and retains no conversation memory between HTTP calls.
- On every user prompt, `domain-service` queries `MessageRepository.findRecentContextBySessionId(sessionId, limit)` (default `20` completed turns).
- Only `completed` rows are included in context so previously `failed` or currently `pending` turns never pollute Gemma's prompt template.
- Rows are transformed into the Hugging Face multimodal-compatible schema:
  ```json
  {
    "role": "user",
    "content": [{ "type": "text", "text": "..." }]
  }
  ```

### 2. Async Execution & Timeout Protection
- `HttpRobotReplyClient` uses native `fetch` paired with an `AbortController` bounded by `ROBOT_REPLY_SERVICE_TIMEOUT_MS` (default `60000ms` to accommodate local CPU/GPU inference latency).
- If `robot-reply-service` fails or times out:
  - When `ROBOT_REPLY_SERVICE_FALLBACK_TO_MOCK=true`, `HttpRobotReplyClient` falls back to an in-process mock reply so the UI remains usable during local setup or cloud previews.
  - When `ROBOT_REPLY_SERVICE_FALLBACK_TO_MOCK=false`, `ChatService` marks the pending assistant row as `status = 'failed'` in `robot_db.db` and returns HTTP `502 Bad Gateway` so `user-web` can display an inline **Retry** button.

### 3. Auto-Titling New Conversations
- Sessions created from the welcome screen start with the placeholder title `"New Chat"`.
- When the first user prompt arrives (`messageCount === 0`), `ChatService` truncates the prompt to a clean 48-character title and updates `chat_sessions.title` automatically. Users can also rename or delete any session at any time.

### 4. Local Model Isolation & Memory Safety
- Because `gemma-4-E4B-it` weights are large and stored only on the developer's machine (`backend/robot-reply-service/src/resources/gemma-4-E4B-it/`), `ModelFactory` inspects `ROBOT_REPLY_SERVICE_MODEL_MODE` (`auto`, `gemma`, `mock`).
- In `auto` mode, `LocalGemmaAdapter` is instantiated only if `config.json` exists in the configured model path; otherwise `MockReplyAdapter` is selected without importing heavy GPU weights.
