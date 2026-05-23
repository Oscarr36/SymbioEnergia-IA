import json
import logging
from flask import request, jsonify
from src.services import llm_service

logger = logging.getLogger(__name__)


def ask_llm():
    data = request.get_json(silent=True) or {}
    prompt = data.get("prompt", "").strip()
    if not prompt:
        return jsonify({"error": "Campo 'prompt' requerido"}), 400
    if len(prompt) > 4000:
        return jsonify({"error": "Prompt demasiado largo (máx 4000 caracteres)"}), 400
    response = llm_service.ask(prompt)
    if response is None:
        return jsonify({"error": "Error al contactar con GROQ"}), 503
    return jsonify({"response": response})


def ask_analysis():
    data = request.get_json(silent=True) or {}
    analysis_type = data.get("analysis_type", "general")
    location_data = data.get("location_data", {})
    user_question = data.get("question")

    raw = llm_service.ask_about_analysis(analysis_type, location_data, user_question)
    if raw is None:
        return jsonify({"error": "Error al contactar con GROQ"}), 503

    # Intentar parsear como JSON estructurado
    try:
        # Limpiar posibles bloques de código markdown que el LLM añada
        clean = raw.strip()
        if clean.startswith("```"):
            clean = clean.split("```")[1]
            if clean.startswith("json"):
                clean = clean[4:]
        report = json.loads(clean)
        return jsonify({"structured": True, "report": report})
    except (json.JSONDecodeError, ValueError):
        logger.warning("LLM no devolvió JSON válido, retornando texto plano")
        return jsonify({"structured": False, "response": raw})
