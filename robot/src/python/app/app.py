from transformers import pipeline
from transformers import AutoModelForImageTextToText, AutoProcessor

GEMMA_PATH = "C:/Users/learn/Sources/frog-trip-ai/robot/src/resources/gemma-4-E4B-it"
GEMMA_MODEL_NAME = "google/gemma-4-E2B-it"

class AppContext():
    context = None
    def __init__(self):
        self._model = AutoModelForImageTextToText.from_pretrained(
            GEMMA_PATH,
            device_map="auto",
            attn_implementation="eager"
        )
        self._processor = AutoProcessor.from_pretrained(
            GEMMA_PATH,
            padding_side="left",
        )
    @classmethod
    def get_instance(cls):
        if cls.context == None:
            cls.context = cls()
            return cls.context
        return cls.context
    @property
    def model(self):
        return self._model
    @property
    def processor(self):
        return self._processor

def use_app() -> AppContext:
    return AppContext.get_instance()
    