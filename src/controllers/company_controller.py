"""
company_controller.py — Registro y consulta de empresas en la red SymbioEnergia.
"""
import math
import logging
from flask import request, jsonify
from src import db
from src.models.company_model import Company

logger = logging.getLogger(__name__)

# Radio de búsqueda por defecto (km)
_DEFAULT_RADIUS_KM = 5.0


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Distancia Haversine entre dos puntos en km."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def register_company():
    """
    POST /api/companies
    Body: { name, lat, lon, annual_kwh, sector, solar_capacity_kwp?, contact_email? }
    """
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    lat = data.get("lat")
    lon = data.get("lon")
    annual_kwh = data.get("annual_kwh")

    if not name:
        return jsonify({"error": "Campo 'name' requerido"}), 400
    if lat is None or lon is None:
        return jsonify({"error": "Campos 'lat' y 'lon' requeridos"}), 400

    try:
        lat = float(lat)
        lon = float(lon)
    except (TypeError, ValueError):
        return jsonify({"error": "'lat' y 'lon' deben ser números"}), 400

    if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
        return jsonify({"error": "Coordenadas fuera de rango"}), 400

    try:
        annual_kwh = float(annual_kwh) if annual_kwh is not None else None
    except (TypeError, ValueError):
        annual_kwh = None

    solar_capacity_kwp = data.get("solar_capacity_kwp")
    try:
        solar_capacity_kwp = float(solar_capacity_kwp) if solar_capacity_kwp is not None else None
    except (TypeError, ValueError):
        solar_capacity_kwp = None

    contact_email = (data.get("contact_email") or "").strip() or None
    sector = (data.get("sector") or "").strip() or None

    try:
        for existing in Company.query.all():
            if existing.lat and existing.lon and _haversine_km(lat, lon, existing.lat, existing.lon) < 0.05:
                return jsonify({
                    "error": "Este edificio ya está registrado en la red SymbioEnergia",
                    "registered_by": existing.name,
                    "conflict": True,
                }), 409
    except Exception as e:
        logger.warning("Error al verificar duplicados: %s", e)

    try:
        company = Company(
            name=name,
            lat=lat,
            lon=lon,
            annual_kwh=annual_kwh,
            sector=sector,
            solar_capacity_kwp=solar_capacity_kwp,
            contact_email=contact_email,
        )
        db.session.add(company)
        db.session.commit()
        logger.info("Empresa registrada: %s (id=%d)", name, company.id)
        return jsonify({
            "id": company.id,
            "name": company.name,
            "lat": company.lat,
            "lon": company.lon,
            "message": "Empresa registrada en la red SymbioEnergia",
        }), 201
    except Exception as e:
        db.session.rollback()
        logger.error("Error al registrar empresa: %s", e)
        return jsonify({"error": "Error interno al guardar la empresa"}), 500


def get_companies():
    """
    GET /api/companies
    Query params opcionales: lat, lon, radius_km (default 5)
    """
    lat_q = request.args.get("lat", type=float)
    lon_q = request.args.get("lon", type=float)
    radius_km = request.args.get("radius_km", default=_DEFAULT_RADIUS_KM, type=float)

    try:
        all_companies = Company.query.all()
    except Exception as e:
        logger.error("Error al consultar empresas: %s", e)
        return jsonify({"error": "Error al consultar la base de datos"}), 500

    results = []
    for c in all_companies:
        include = True
        distance_km = None

        if lat_q is not None and lon_q is not None:
            try:
                distance_km = _haversine_km(lat_q, lon_q, c.lat, c.lon)
                include = distance_km <= radius_km
            except Exception:
                include = True

        if include:
            entry = {
                "id": c.id,
                "name": c.name,
                "lat": c.lat,
                "lon": c.lon,
                "annual_kwh": c.annual_kwh,
                "sector": c.sector,
                "solar_capacity_kwp": c.solar_capacity_kwp,
                "contact_email": c.contact_email,
                "registered_at": c.registered_at.isoformat() if c.registered_at else None,
                "source": "registered",
            }
            if distance_km is not None:
                entry["distance_km"] = round(distance_km, 2)
            results.append(entry)

    return jsonify({"companies": results, "total": len(results)})
