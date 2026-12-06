from flask import Blueprint, jsonify, request

from app.app import use_app

reply_bp = Blueprint("reply_api", __name__)


@reply_bp.get("/health")
def health_check():
    ctx = use_app()
    status = ctx.reply_service.get_model_status()
    return jsonify(
        {
            "status": "ok" if status["ready"] else "degraded",
            "service": "robot-reply-service",
            "adapter": status["adapter"],
            "model": status["model"],
            "ready": status["ready"],
        }
    )


@reply_bp.get("/api/v1/models")
def list_models():
    ctx = use_app()
    status = ctx.reply_service.get_model_status()
    return jsonify(
        {
            "activeModel": status["model"],
            "adapter": status["adapter"],
            "ready": status["ready"],
            "supportedModes": ["auto", "gemma", "mock"],
        }
    )


@reply_bp.post("/api/v1/reply")
def generate_reply():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Request body must be valid JSON."}), 400

    messages = payload.get("messages")
    if not isinstance(messages, list) or len(messages) == 0:
        return (
            jsonify({"error": "Field 'messages' must be a non-empty array."}),
            400,
        )

    valid_roles = {"system", "user", "assistant"}
    for idx, msg in enumerate(messages):
        if not isinstance(msg, dict):
            return jsonify({"error": f"Message at index {idx} must be an object."}), 400
        if msg.get("role") not in valid_roles:
            return (
                jsonify(
                    {
                        "error": f"Message at index {idx} has invalid role; expected one of system, user, assistant."
                    }
                ),
                400,
            )
        if "content" not in msg:
            return (
                jsonify({"error": f"Message at index {idx} is missing 'content'."}),
                400,
            )

    generation_config = payload.get("generationConfig")
    ctx = use_app()
    try:
        result = ctx.reply_service.create_reply(messages, generation_config)
        return jsonify(
            {
                "reply": result.reply,
                "model": result.model,
                "adapter": result.adapter,
                "latencyMs": result.latency_ms,
            }
        )
    except Exception as exc:
        return jsonify({"error": f"Inference failed: {str(exc)}"}), 500
