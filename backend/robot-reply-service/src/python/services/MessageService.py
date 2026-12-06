from transformers import pipeline
from transformers import AutoModelForImageTextToText, AutoProcessor
from app import use_app

def perform_mock_message():
    app = use_app()
    messages = [
        # user assistant system
        {
            "role": "user", "content": [
                {"type": "text", "text": "Hello, How is your day?"},
            ]
        },
        {
            "role": "assistant", "content": [
                {"type": "text", "text": "How is **your** day going? I hope it's been a good one so far"},
            ]
        },
        {
            "role": "user", "content": [
                {"type": "text", "text": "what is the date today? "},
            ]
        },
    ]
    inputs = app.processor.apply_chat_template(
        messages,
        tokenize=True,
        return_dict=True,
        return_tensors="pt",
        add_generation_prompt=True,
    ).to(app.model.device)
    input_len = inputs["input_ids"].shape[-1]

    output = app.model.generate(**inputs, max_new_tokens=50, cache_implementation="static")
    print(app.processor.decode(output[0][input_len:], skip_special_tokens=True))