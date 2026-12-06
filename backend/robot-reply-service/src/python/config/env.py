import os
from pathlib import Path
from dotenv import load_dotenv

CONFIG_DIR = Path(__file__).resolve().parent
SERVICE_ROOT = CONFIG_DIR.parent.parent.parent
REPO_ROOT = SERVICE_ROOT.parent.parent

# Load service-local .env first, then fallback to repository root .env
load_dotenv(SERVICE_ROOT / ".env")
load_dotenv(REPO_ROOT / ".env")

ROBOT_REPLY_SERVICE_SERVER_PORT = int(
    os.getenv("ROBOT_REPLY_SERVICE_SERVER_PORT") or "8081"
)

_raw_gemma_path = os.getenv(
    "ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH",
    "./src/resources/gemma-4-E4B-it",
).strip()

if _raw_gemma_path and not os.path.isabs(_raw_gemma_path):
    ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH = str((SERVICE_ROOT / _raw_gemma_path).resolve())
else:
    ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH = _raw_gemma_path

ROBOT_REPLY_SERVICE_MODEL_MODE = (
    os.getenv("ROBOT_REPLY_SERVICE_MODEL_MODE", "auto").strip().lower()
)