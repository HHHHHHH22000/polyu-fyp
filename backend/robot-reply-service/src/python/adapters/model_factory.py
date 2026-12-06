from pathlib import Path

from adapters.local_gemma_adapter import GEMMA_MODEL_NAME, LocalGemmaAdapter
from adapters.mock_reply_adapter import MockReplyAdapter
from config.env import (
    ROBOT_REPLY_SERVICE_MODEL_MODE,
    ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH,
)
from interfaces.reply_model import IReplyModel


def _has_local_weights(model_path: str) -> bool:
    if not model_path:
        return False
    path = Path(model_path)
    return path.is_dir() and (path / "config.json").is_file()


def create_reply_model() -> IReplyModel:
    """Instantiate the configured IReplyModel adapter based on env settings."""
    mode = ROBOT_REPLY_SERVICE_MODEL_MODE

    if mode == "mock":
        return MockReplyAdapter(model_name=GEMMA_MODEL_NAME)

    if mode == "gemma":
        if not ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH:
            raise RuntimeError(
                "ROBOT_REPLY_SERVICE_MODEL_MODE=gemma requires ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH."
            )
        return LocalGemmaAdapter(model_path=ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH)

    # Default 'auto' mode: use local Gemma weights when present, otherwise switch to mock adapter
    if _has_local_weights(ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH):
        return LocalGemmaAdapter(model_path=ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH)

    return MockReplyAdapter(model_name=GEMMA_MODEL_NAME)
