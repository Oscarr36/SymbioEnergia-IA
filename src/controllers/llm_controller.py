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

    # Anonimización transparente: obtener resumen antes de llamar a ask()
    anonymization_summary = None
    try:
        from src.services import anonymizer_service
        anon_result = anonymizer_service.anonymize(prompt)
        anonymization_summary = {
            "method": anon_result["method"],
            "entities_found": anon_result["entities_found"],
        }
    except Exception as e:
        logger.warning("Error obteniendo resumen de anonimización: %s", e)

    response = llm_service.ask(prompt)
    if response is None:
        return jsonify({"error": "Error al contactar con el LLM"}), 503

    result = {
        "response": response,
        "provider": llm_service.get_active_provider(),
    }
    if anonymization_summary is not None:
        result["anonymization"] = anonymization_summary

    return jsonify(result)


def ask_analysis():
    data = request.get_json(silent=True) or {}
    analysis_type = data.get("analysis_type", "general")
    location_data = data.get("location_data", {})
    user_question = data.get("question")

    # Construir prompt para anonimización transparente
    context_str = "\n".join(f"- {k}: {v}" for k, v in location_data.items())
    full_prompt = f"Contexto: {analysis_type}\n{context_str}"
    if user_question:
        full_prompt += f"\nPregunta: {user_question}"

    anonymization_summary = None
    try:
        from src.services import anonymizer_service
        anon_result = anonymizer_service.anonymize(full_prompt)
        anonymization_summary = {
            "method": anon_result["method"],
            "entities_found": anon_result["entities_found"],
        }
    except Exception as e:
        logger.warning("Error obteniendo resumen de anonimización: %s", e)

    raw = llm_service.ask_about_analysis(analysis_type, location_data, user_question)
    if raw is None:
        return jsonify({"error": "Error al contactar con el LLM"}), 503

    # Intentar parsear como JSON estructurado
    try:
        clean = raw.strip()
        if clean.startswith("```"):
            clean = clean.split("```")[1]
            if clean.startswith("json"):
                clean = clean[4:]
        report = json.loads(clean)
        result = {"structured": True, "report": report, "provider": llm_service.get_active_provider()}
        if anonymization_summary is not None:
            result["anonymization"] = anonymization_summary
        return jsonify(result)
    except (json.JSONDecodeError, ValueError):
        logger.warning("LLM no devolvió JSON válido, retornando texto plano")
        result = {"structured": False, "response": raw, "provider": llm_service.get_active_provider()}
        if anonymization_summary is not None:
            result["anonymization"] = anonymization_summary
        return jsonify(result)
