from flask import request, jsonify
from src import db
from src.services import lidar_service, climate_service, regulatory_service
from src.controllers.company_controller import _haversine_km
from src.services.rate_limiter import is_rate_limited, get_client_ip


def get_building_summary():
    if is_rate_limited(f'bsummary_{get_client_ip()}', max_per_window=30, window_seconds=60):
        return jsonify({'error': 'Demasiadas consultas. Espera un momento.'}), 429

    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    if lat is None or lon is None:
        return jsonify({"error": "lat and lon are required"}), 400
    if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
        return jsonify({"error": "lat/lon out of valid range"}), 400

    try:
        geo = lidar_service.analyze_roof(lat, lon)
        climate = climate_service.get_climate(lat, lon)
        regulatory = regulatory_service.get_subsidies(lat, lon)
    except Exception as e:
        return jsonify({"error": str(e), "lat": lat, "lon": lon}), 503

    usable_area = geo.get("usable_area_m2", 0) or 0
    capacity_kwp = geo.get("solar_capacity_kwp", 0) or 0
    solar_annual = climate.get("solar_annual_kwh_per_kwp", 0) or 0

    solar_kwh_year = round(capacity_kwp * solar_annual)
    panel_count = round(usable_area / 2.0)
    co2_savings_t = round(solar_kwh_year * 0.00023, 1)

    is_aragon = regulatory.get("is_aragon", False) if isinstance(regulatory, dict) else False
    rate = 0.40 if is_aragon else 0.30
    cap = 500000 if is_aragon else 150000
    subsidy_max = min(round(capacity_kwp * 900 * rate), cap)

    registered_by = None
    try:
        from src.models.company_model import Company
        from sqlalchemy import select
        for c in db.session.execute(select(Company)).scalars().all():
            if c.lat and c.lon and _haversine_km(lat, lon, c.lat, c.lon) < 0.05:
                registered_by = {"id": c.id, "name": c.name}
                break
    except Exception:
        pass

    return jsonify({
        "building_name": geo.get("building_name", "Edificio"),
        "total_area_m2": geo.get("total_area_m2", 0),
        "usable_area_m2": usable_area,
        "solar_kwh_year": solar_kwh_year,
        "panel_count": panel_count,
        "co2_savings_t": co2_savings_t,
        "subsidy_max_eur": subsidy_max,
        "is_aragon": is_aragon,
        "confidence_level": geo.get("confidence_level", "media"),
        "data_source": "OpenStreetMap + Open-Meteo + BOA",
        "registered_by": registered_by,
    })
