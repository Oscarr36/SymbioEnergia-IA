import logging
from flask import request, jsonify
from src.services import invoice_service

logger = logging.getLogger(__name__)

_MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB


def analyze_invoice():
    """
    POST /api/analyze-invoice
    Multipart: campo 'invoice' con el PDF de la factura eléctrica.
    Devuelve: { kwh_annual, cost_annual_eur, tariff, confidence, source }
    """
    if 'invoice' not in request.files:
        return jsonify({"error": "Falta el campo 'invoice' en el formulario"}), 400

    f = request.files['invoice']

    if not f.filename.lower().endswith('.pdf'):
        return jsonify({"error": "Solo se aceptan ficheros PDF"}), 415

    pdf_bytes = f.read(_MAX_FILE_BYTES + 1)
    if len(pdf_bytes) > _MAX_FILE_BYTES:
        return jsonify({"error": "El fichero supera el límite de 5 MB"}), 413

    try:
        result = invoice_service.extract_from_invoice(pdf_bytes)
        return jsonify(result)
    except Exception as e:
        logger.error("Error al analizar factura: %s", e)
        return jsonify({"error": "Error interno al procesar la factura"}), 500
