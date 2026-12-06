call .\.venv\Scripts\activate
pip install -r .\backend\robot-reply-service\requirements.txt

python .\backend\robot-reply-service\src\python\__main__.py