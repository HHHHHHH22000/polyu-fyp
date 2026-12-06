from typing import Any, Optional

from interfaces.reply_model import (
    ChatMessage,
    GenerationConfig,
    IReplyModel,
    ModelReplyResult,
)


class ReplyService:
    """Application service delegating chat context inference to an abstract IReplyModel."""

    def __init__(self, model: IReplyModel) -> None:
        self._model = model

    def get_model_status(self) -> dict[str, Any]:
        return {
            "model": self._model.model_name,
            "adapter": self._model.adapter_name,
            "ready": self._model.is_ready(),
        }

    def create_reply(
        self,
        raw_messages: list[dict[str, Any]],
        raw_config: Optional[dict[str, Any]] = None,
    ) -> ModelReplyResult:
        messages = [ChatMessage.from_dict(item) for item in raw_messages]
        config: Optional[GenerationConfig] = None
        if isinstance(raw_config, dict):
            max_new_tokens = int(raw_config.get("maxNewTokens", 256))
            temperature = (
                float(raw_config["temperature"])
                if raw_config.get("temperature") is not None
                else None
            )
            config = GenerationConfig(
                max_new_tokens=max_new_tokens,
                temperature=temperature,
            )

        return self._model.generate_reply(messages=messages, config=config)
