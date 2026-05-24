"""
company_controller.py — Registro y consulta de empresas en la red SymbioEnergia.
"""
import math
import logging
from flask import request, jsonify, session
from sqlalchemy import select
from src import db
from src.models.company_model import Company
from src.services.rate_limiter import is_rate_limited, get_client_ip

logger = logging.getLogger(__name__)

_DEFAULT_RADIUS_KM = 5.0
_DUPLICATE_THRESHOLD_M = 50.0  # metros


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def register_company():
    """
    POST /api/companies — Registra una empresa en la red (requiere sesión).
    Body: { name, lat, lon, annual_kwh?, sector?, solar_capacity_kwp?, contact_email? }
    """
    user_id = session.get('user_id')
    if not user_id:
        return jsonify({'error': 'Debes iniciar sesión para registrar tu empresa'}), 401

    if is_rate_limited(f'company_reg_{user_id}', max_per_window=5, window_seconds=3600):
        return jsonify({'error': 'Demasiados intentos. Espera antes de volver a intentarlo.'}), 429

    data = request.get_json(silent=True) or {}

    name = (data.get('name') or '').strip()
    lat = data.get('lat')
    lon = data.get('lon')

    if not name:
        return jsonify({'error': "Campo 'name' requerido"}), 400
    if lat is None or lon is None:
        return jsonify({'error': "Campos 'lat' y 'lon' requeridos"}), 400

    try:
        lat, lon = float(lat), float(lon)
    except (TypeError, ValueError):
        return jsonify({'error': "'lat' y 'lon' deben ser números"}), 400

    if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
        return jsonify({'error': 'Coordenadas fuera de rango'}), 400

    def _to_float(v):
        try:
            return float(v) if v is not None else None
        except (TypeError, ValueError):
            return None

    annual_kwh = _to_float(data.get('annual_kwh'))
    solar_capacity_kwp = _to_float(data.get('solar_capacity_kwp'))
    contact_email = (data.get('contact_email') or '').strip() or None
    sector = (data.get('sector') or '').strip() or None

    try:
        all_companies = db.session.execute(select(Company)).scalars().all()

        # Si el usuario ya tiene una empresa registrada, actualízala
        user_company = next((c for c in all_companies if c.user_id == user_id), None)
        if user_company:
            user_company.name = name
            user_company.lat = lat
            user_company.lon = lon
            if annual_kwh is not None:
                user_company.annual_kwh = annual_kwh
            if solar_capacity_kwp is not None:
                user_company.solar_capacity_kwp = solar_capacity_kwp
            if contact_email:
                user_company.contact_email = contact_email
            if sector:
                user_company.sector = sector
            db.session.commit()
            return jsonify({
                'id': user_company.id,
                'name': user_company.name,
                'lat': user_company.lat,
                'lon': user_company.lon,
                'message': 'Tu empresa ha sido actualizada en la red SymbioEnergia',
                'updated': True,
            }), 200

        # Verificar duplicado geográfico (otra empresa a <50m)
        for existing in all_companies:
            if existing.lat and existing.lon:
                dist_m = _haversine_km(lat, lon, existing.lat, existing.lon) * 1000
                if dist_m < _DUPLICATE_THRESHOLD_M:
                    return jsonify({
                        'error': 'Este edificio ya está registrado en la red SymbioEnergia',
                        'registered_by': existing.name,
                        'conflict': True,
                    }), 409

        company = Company(
            user_id=user_id,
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
        logger.info('Empresa registrada: %s (user=%d, id=%d)', name, user_id, company.id)
        return jsonify({
            'id': company.id,
            'name': company.name,
            'lat': company.lat,
            'lon': company.lon,
            'message': 'Empresa registrada en la red SymbioEnergia',
        }), 201

    except Exception as e:
        db.session.rollback()
        logger.error('Error al registrar empresa: %s', e)
        return jsonify({'error': 'Error interno al guardar la empresa'}), 500


def get_companies():
    """
    GET /api/companies — Lista empresas registradas.
    Query params opcionales: lat, lon, radius_km (default 5)
    """
    lat_q = request.args.get('lat', type=float)
    lon_q = request.args.get('lon', type=float)
    radius_km = request.args.get('radius_km', default=_DEFAULT_RADIUS_KM, type=float)

    try:
        all_companies = db.session.execute(select(Company)).scalars().all()
    except Exception as e:
        logger.error('Error al consultar empresas: %s', e)
        return jsonify({'error': 'Error al consultar la base de datos'}), 500

    results = []
    for c in all_companies:
        include = True
        distance_km = None

        if lat_q is not None and lon_q is not None and c.lat and c.lon:
            try:
                distance_km = _haversine_km(lat_q, lon_q, c.lat, c.lon)
                include = distance_km <= radius_km
            except Exception:
                include = True

        if include:
            entry = {
                'id': c.id,
                'name': c.name,
                'lat': c.lat,
                'lon': c.lon,
                'annual_kwh': c.annual_kwh,
                'sector': c.sector,
                'solar_capacity_kwp': c.solar_capacity_kwp,
                'contact_email': c.contact_email,
                'registered_at': c.registered_at.isoformat() if c.registered_at else None,
                'source': 'registered',
            }
            if distance_km is not None:
                entry['distance_km'] = round(distance_km, 2)
            results.append(entry)

    return jsonify({'companies': results, 'total': len(results)})
