import logging
from typing import Optional
from flask import current_app

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = """Eres SymbioBot, un asistente IA experto en eficiencia energética industrial,
normativa española de autoconsumo (RD 244/2019, RD-ley 7/2026), subvenciones STEP Aragón,
y análisis técnico de proyectos fotovoltaicos en cubiertas industriales.

Responde siempre en español, con un tono profesional pero accesible.
Usa datos objetivos, evita suposiciones sin base.
Si no sabes la respuesta, indícalo claramente."""


def ask(prompt: str, model: str = "llama3-70b-8192", temperature: float = 0.3, max_tokens: int = 1024) -> Optional[str]:
    api_key = None
    try:
        api_key = current_app.config.get("GROQ_API_KEY", "")
    except RuntimeError:
        api_key = ""

    if not api_key:
        logger.warning("GROQ_API_KEY no configurada")
        return _fallback_response(prompt)

    try:
        from groq import Groq
        client = Groq(api_key=api_key)
        completion = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt},
            ],
            temperature=temperature,
            max_tokens=max_tokens,
        )
        return completion.choices[0].message.content
    except ImportError:
        logger.warning("groq no instalado, usando fallback")
        return _fallback_response(prompt)
    except Exception as e:
        logger.error("Error llamando a GROQ: %s", e)
        return _fallback_response(prompt)


def ask_about_analysis(analysis_type: str, location_data: dict, user_question: str = None) -> Optional[str]:
    context_parts = []
    for k, v in location_data.items():
        context_parts.append(f"- {k}: {v}")
    context = "\n".join(context_parts)

    if user_question:
        prompt = f"""Contexto del análisis ({analysis_type}):
{context}

Pregunta del usuario: {user_question}

Responde basándote en el contexto proporcionado y tu conocimiento de normativa y eficiencia energética en España."""
    else:
        prompt = f"""Contexto del análisis ({analysis_type}):
{context}

Genera un resumen ejecutivo para el equipo directivo de la empresa,
destacando los hallazgos principales, oportunidades de ahorro,
y recomendaciones accionables."""
    return ask(prompt)


def _fallback_response(prompt: str) -> str:
    if "resumen" in prompt.lower() or "ejecutivo" in prompt.lower():
        return (
            "**Resumen preliminar disponible**\n\n"
            "El análisis se ha completado con datos de fuentes oficiales (Open-Meteo, OpenStreetMap, GeoAPI.es). "
            "Para generar un informe ejecutivo detallado con recomendaciones personalizadas, "
            "configura la clave GROQ_API_KEY en el archivo .env.\n\n"
            "**Recomendación:** Con GROQ activado, podrás obtener explicaciones en lenguaje natural "
            "adaptadas a tu perfil de consumo y normativa local (STEP Aragón, RD-ley 7/2026)."
        )
    return (
        "No se pudo contactar con el modelo de lenguaje (GROQ). "
        "Verifica que GROQ_API_KEY está configurada correctamente en config/.env.\n\n"
        "Mientras tanto, los datos mostrados provienen de fuentes directas (Open-Meteo, GeoAPI.es, OSM) "
        "y son plenamente operativos."
    )
