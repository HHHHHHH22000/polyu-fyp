from app.app import create_flask_app
from config.env import ROBOT_REPLY_SERVICE_SERVER_PORT


def main() -> None:
    app = create_flask_app()
    app.run(host="0.0.0.0", port=ROBOT_REPLY_SERVICE_SERVER_PORT)


if __name__ == "__main__":
    main()