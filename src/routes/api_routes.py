from flask import Blueprint, request, jsonify
from src.controllers import (
    geo_controller, climate_controller,
    symbiosis_controller, regulatory_controller, financial_controller,
    dashboard_controller
)
from src.controllers import weather_controller, building_summary_controller, llm_controller
from src.services import geocoding_service

api_bp = Blueprint('api', __name__)

@api_bp.route('/dashboard')
def dashboard_kpis():
    return jsonify(dashboard_controller.get_dashboard_data())

@api_bp.route('/geo')
def geo():
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    return jsonify(geo_controller.get_geo_analysis(lat, lon))

@api_bp.route('/climate')
def climate():
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    return jsonify(climate_controller.get_climate_analysis(lat, lon))

@api_bp.route('/symbiosis')
def symbiosis():
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    return jsonify(symbiosis_controller.find_symbiosis(lat, lon))

@api_bp.route('/regulatory')
def regulatory():
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    return jsonify(regulatory_controller.get_regulatory_info(lat, lon))

@api_bp.route('/financial')
def financial():
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    kwh = request.args.get('kwh', type=float, default=185000)
    return jsonify(financial_controller.calculate_financial(lat, lon, kwh))


@api_bp.route('/geocode')
def geocode_address():
    """
    Geocodifica una dirección.
    Parámetros: q (dirección a buscar)
    """
    q = request.args.get('q', '').strip()
    if not q or len(q) < 3:
        return jsonify({"error": "Parámetro q requerido (mínimo 3 caracteres)"}), 400
    if len(q) > 200:
        return jsonify({"error": "Consulta demasiado larga"}), 400
    return jsonify(geocoding_service.geocode(q))


@api_bp.route('/reverse-geocode')
def reverse_geocode():
    """
    Geocodificación inversa: coordenadas → dirección.
    Parámetros: lat, lon
    """
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    if lat is None or lon is None:
        return jsonify({"error": "Parámetros lat y lon requeridos"}), 400
    if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
        return jsonify({"error": "Coordenadas fuera de rango"}), 400
    return jsonify(geocoding_service.reverse_geocode(lat, lon))

@api_bp.route('/weather')
def weather():
    return weather_controller.get_realtime_weather()

@api_bp.route('/building-summary')
def building_summary():
    return building_summary_controller.get_building_summary()

@api_bp.route('/province')
def province():
    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)
    if lat is None or lon is None:
        return jsonify({"error": "lat y lon requeridos"}), 400
    return jsonify(geo_controller.get_province(lat, lon))

@api_bp.route('/llm', methods=['POST'])
def llm():
    return llm_controller.ask_llm()

@api_bp.route('/llm/analysis', methods=['POST'])
def llm_analysis():
    return llm_controller.ask_analysis()

@api_bp.route('/provinces-geojson')
def provinces_geojson():
    from flask import send_from_directory
    import os
    geo_path = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'geo')
    return send_from_directory(geo_path, 'spain-provinces.geojson', mimetype='application/geo+json')
