from typing import Optional

from flask import Flask
from flask_cors import CORS

from adapters.model_factory import create_reply_model
from interfaces.reply_model import IReplyModel
from services.reply_service import ReplyService


class AppContext:
    """Singleton wiring IReplyModel implementation to ReplyService."""

    _instance: Optional["AppContext"] = None

    def __init__(self, model: Optional[IReplyModel] = None) -> None:
        self._model: IReplyModel = model or create_reply_model()
        self._reply_service = ReplyService(self._model)

    @classmethod
    def get_instance(cls) -> "AppContext":
        if cls._instance is None:
            cls._instance = cls()
        return cls._instance

    @property
    def model(self) -> IReplyModel:
        return self._model

    @property
    def reply_service(self) -> ReplyService:
        return self._reply_service


def use_app() -> AppContext:
    return AppContext.get_instance()


def create_flask_app() -> Flask:
    app = Flask(__name__)
    CORS(app)

    # Eagerly initialize model adapter on startup
    use_app()

    from controllers.reply_controller import reply_bp

    app.register_blueprint(reply_bp)
    return app