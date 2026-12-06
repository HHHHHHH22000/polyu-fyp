# Robot Reply Service API (`robot-reply-service`)

`backend/robot-reply-service` is a stateless Python Flask server listening on port `8081` (`0.0.0.0:8081`). It acts solely as an HTTP proxy over the abstracted `IReplyModel` interface and never reads from or writes to any database.

---

## Model Abstraction Layer

All Flask endpoints delegate through `ReplyService` to the `IReplyModel` abstract base class (`src/python/interfaces/reply_model.py`):

- **`IReplyModel` Contract**:
  - `model_name -> str`
  - `adapter_name -> str` (`"gemma"` or `"mock"`)
  - `is_ready() -> bool`
  - `generate_reply(messages: list[ChatMessage], config: Optional[GenerationConfig]) -> ModelReplyResult`
- **Concrete Implementations**:
  - `LocalGemmaAdapter`: Loads `AutoModelForImageTextToText` and `AutoProcessor` from `ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH`.
  - `MockReplyAdapter`: Provides deterministic replies without requiring PyTorch or local weights.
- **Mode Selection (`ROBOT_REPLY_SERVICE_MODEL_MODE`)**:
  - `auto` *(default)*: Loads `LocalGemmaAdapter` if `config.json` exists in `ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH`; otherwise loads `MockReplyAdapter`.
  - `gemma`: Strictly requires local Gemma weights at startup.
  - `mock`: Forces `MockReplyAdapter`.

---

## Endpoints

### `GET /health`
Returns service readiness and active model adapter metadata.

**Response (`200 OK`)**:
```json
{
  "status": "ok",
  "service": "robot-reply-service",
  "adapter": "gemma",
  "model": "google/gemma-4-E2B-it",
  "ready": true
}
```

---

### `GET /api/v1/models`
Inspects the active model and supported switching modes.

**Response (`200 OK`)**:
```json
{
  "activeModel": "google/gemma-4-E2B-it",
  "adapter": "mock",
  "ready": true,
  "supportedModes": ["auto", "gemma", "mock"]
}
```

---

### `POST /api/v1/reply`
Generates the next assistant reply given an ordered list of chat context messages.

**Request Body**:
```json
{
  "messages": [
    {
      "role": "user",
      "content": [{ "type": "text", "text": "Hello, how is your day?" }]
    },
    {
      "role": "assistant",
      "content": [{ "type": "text", "text": "Doing well! How can I help?" }]
    },
    {
      "role": "user",
      "content": [{ "type": "text", "text": "What is the date today?" }]
    }
  ],
  "generationConfig": {
    "maxNewTokens": 256,
    "temperature": 0.7
  }
}
```

- `messages`: Required non-empty array. Each entry must have `role` in `{"system", "user", "assistant"}` and `content` (either a string or array of `{ type, text }` objects).
- `generationConfig`: Optional object supporting `maxNewTokens` (int) and `temperature` (float).

**Response (`200 OK`)**:
```json
{
  "reply": "Today's date is Sunday, December 6, 2026.",
  "model": "google/gemma-4-E2B-it",
  "adapter": "gemma",
  "latencyMs": 412
}
```

**Error Responses**:
- `400 Bad Request`: Invalid JSON, empty `messages` array, invalid `role`, or missing `content`.
- `500 Internal Server Error`: Unexpected inference exception.

---

## Running Locally

```bash
cd backend/robot-reply-service
pip install -r requirements.txt
python src/python/__main__.py
```
