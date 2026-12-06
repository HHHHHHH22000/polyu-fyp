from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from typing import Any, Optional


@dataclass
class ChatContentPart:
    type: str = "text"
    text: str = ""


@dataclass
class ChatMessage:
    role: str
    content: list[ChatContentPart] = field(default_factory=list)

    @classmethod
    def from_dict(cls, raw: dict[str, Any]) -> "ChatMessage":
        role = str(raw.get("role", "user")).strip()
        raw_content = raw.get("content", "")

        parts: list[ChatContentPart] = []
        if isinstance(raw_content, str):
            parts.append(ChatContentPart(type="text", text=raw_content))
        elif isinstance(raw_content, list):
            for item in raw_content:
                if isinstance(item, dict):
                    parts.append(
                        ChatContentPart(
                            type=str(item.get("type", "text")),
                            text=str(item.get("text", "")),
                        )
                    )
        return cls(role=role, content=parts)

    def to_template_dict(self) -> dict[str, Any]:
        return {
            "role": self.role,
            "content": [{"type": part.type, "text": part.text} for part in self.content],
        }

    def plain_text(self) -> str:
        return " ".join(
            part.text.strip() for part in self.content if part.type == "text" and part.text
        ).strip()


@dataclass
class GenerationConfig:
    max_new_tokens: int = 256
    temperature: Optional[float] = None


@dataclass
class ModelReplyResult:
    reply: str
    model: str
    adapter: str
    latency_ms: int


class IReplyModel(ABC):
    """Abstract interface decoupling Flask API endpoints from the underlying AI model."""

    @property
    @abstractmethod
    def model_name(self) -> str:
        """Identifier of the backing model."""

    @property
    @abstractmethod
    def adapter_name(self) -> str:
        """Identifier of the active adapter implementation (e.g. 'gemma' or 'mock')."""

    @abstractmethod
    def is_ready(self) -> bool:
        """Whether the backing model is initialized and ready to serve requests."""

    @abstractmethod
    def generate_reply(
        self,
        messages: list[ChatMessage],
        config: Optional[GenerationConfig] = None,
    ) -> ModelReplyResult:
        """Generate an assistant reply from ordered chat context messages."""
