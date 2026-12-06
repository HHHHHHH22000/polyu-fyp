from app import use_app
from services import MessageService

def main():
    MessageService.perform_mock_message()

if __name__ == "__main__":
    main()