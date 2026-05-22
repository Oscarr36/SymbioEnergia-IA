from flask import request, jsonify
from src.services import llm_service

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
    response = llm_service.ask_about_analysis(analysis_type, location_data, user_question)
    if response is None:
        return jsonify({"error": "Error al contactar con GROQ"}), 503
    return jsonify({"response": response})
