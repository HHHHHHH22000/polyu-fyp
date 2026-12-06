import datetime
import time
from typing import Optional

from interfaces.reply_model import (
    ChatMessage,
    GenerationConfig,
    IReplyModel,
    ModelReplyResult,
)


class MockReplyAdapter(IReplyModel):
    """Switchable mock adapter used when local Gemma weights are unavailable."""

    def __init__(self, model_name: str = "google/gemma-4-E2B-it") -> None:
        self._model_name = model_name

    @property
    def model_name(self) -> str:
        return self._model_name

    @property
    def adapter_name(self) -> str:
        return "mock"

    def is_ready(self) -> bool:
        return True

    def generate_reply(
        self,
        messages: list[ChatMessage],
        config: Optional[GenerationConfig] = None,
    ) -> ModelReplyResult:
        started = time.perf_counter()
        last_user = next(
            (m.plain_text() for m in reversed(messages) if m.role == "user"),
            "",
        )
        turn_count = len(messages)
        lower = last_user.lower()

        if "date" in lower or "today" in lower:
            today = datetime.date.today().strftime("%A, %B %d, %Y")
            reply = f"Today's date is {today}."
        elif any(greet in lower for greet in ("hello", "hi", "hey")):
            reply = (
                "Hello! I'm running in switchable mock mode behind the robot-reply-service "
                f"interface (context turns received: {turn_count}). How can I help?"
            )
        else:
            reply = (
                f"[Mock {self._model_name}] Processed {turn_count} context message(s). "
                f"Regarding \"{last_user}\": your request was received via the stateless Flask proxy."
            )

        latency_ms = max(1, int((time.perf_counter() - started) * 1000))
        return ModelReplyResult(
            reply=reply,
            model=self._model_name,
            adapter=self.adapter_name,
            latency_ms=latency_ms,
        )
