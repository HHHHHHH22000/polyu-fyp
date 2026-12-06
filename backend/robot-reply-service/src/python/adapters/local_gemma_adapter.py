import time
from typing import Optional

from interfaces.reply_model import (
    ChatMessage,
    GenerationConfig,
    IReplyModel,
    ModelReplyResult,
)

GEMMA_MODEL_NAME = "google/gemma-4-E2B-it"


class LocalGemmaAdapter(IReplyModel):
    """Concrete IReplyModel adapter running local Hugging Face Gemma weights."""

    def __init__(self, model_path: str, model_name: str = GEMMA_MODEL_NAME) -> None:
        from transformers import AutoModelForImageTextToText, AutoProcessor

        self._model_path = model_path
        self._model_name = model_name
        self._model = AutoModelForImageTextToText.from_pretrained(
            model_path,
            device_map="auto",
            attn_implementation="eager",
        )
        self._processor = AutoProcessor.from_pretrained(
            model_path,
            padding_side="left",
        )

    @property
    def model_name(self) -> str:
        return self._model_name

    @property
    def adapter_name(self) -> str:
        return "gemma"

    def is_ready(self) -> bool:
        return self._model is not None and self._processor is not None

    def generate_reply(
        self,
        messages: list[ChatMessage],
        config: Optional[GenerationConfig] = None,
    ) -> ModelReplyResult:
        started = time.perf_counter()
        gen_config = config or GenerationConfig()

        template_messages = [msg.to_template_dict() for msg in messages]
        inputs = self._processor.apply_chat_template(
            template_messages,
            tokenize=True,
            return_dict=True,
            return_tensors="pt",
            add_generation_prompt=True,
        ).to(self._model.device)

        input_len = inputs["input_ids"].shape[-1]
        generate_kwargs: dict = {
            "max_new_tokens": gen_config.max_new_tokens,
            "cache_implementation": "static",
        }
        if gen_config.temperature is not None:
            generate_kwargs["temperature"] = gen_config.temperature
            generate_kwargs["do_sample"] = gen_config.temperature > 0

        output = self._model.generate(**inputs, **generate_kwargs)
        decoded = self._processor.decode(
            output[0][input_len:], skip_special_tokens=True
        ).strip()

        latency_ms = int((time.perf_counter() - started) * 1000)
        return ModelReplyResult(
            reply=decoded,
            model=self._model_name,
            adapter=self.adapter_name,
            latency_ms=latency_ms,
        )
