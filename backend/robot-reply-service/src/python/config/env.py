import os
from dotenv import load_dotenv

dir_path = os.path.dirname(os.path.realpath(__file__))
load_dotenv(dir_path+"/../../../.env")

ROBOT_REPLY_SERVICE_SERVER_PORT=os.getenv("ROBOT_REPLY_SERVICE_SERVER_PORT")
ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH=os.getenv("ROBOT_REPLY_SERVICE_SERVER_GEMMA_PATH") 