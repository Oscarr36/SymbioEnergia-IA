from flask import Blueprint, request, jsonify
from src.controllers import (
    geo_controller, climate_controller,
    symbiosis_controller, regulatory_controller, financial_controller
)

api_bp = Blueprint('api', __name__)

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
