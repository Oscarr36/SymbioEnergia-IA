from flask import Blueprint, jsonify, request

from src.controllers.dashboard_controller import getDashboardData
from src.controllers.geo_controller import getGeoAnalysis
from src.controllers.climate_controller import getClimateAnalysis, checkClimateFeasibility
from src.controllers.symbiosis_controller import getSymbiosisAnalysis
from src.controllers.regulatory_controller import getRegulatoryInfo
from src.controllers.financial_controller import getFinancialAnalysis

api_router = Blueprint("api", __name__)

DEFAULT_LAT = 40.345
DEFAULT_LON = -1.107
DEFAULT_CONSUMPTION = 150000
DEFAULT_ROOF_AREA = 800
DEFAULT_PEAK_KW = 50


@api_router.route("/dashboard")
def apiDashboard():
    lat = request.args.get("lat", DEFAULT_LAT, type=float)
    lon = request.args.get("lon", DEFAULT_LON, type=float)
    consumption = request.args.get("consumption", DEFAULT_CONSUMPTION, type=float)
    data = getDashboardData(lat, lon, consumption)
    return jsonify(data)


@api_router.route("/geo")
def apiGeo():
    lat = request.args.get("lat", DEFAULT_LAT, type=float)
    lon = request.args.get("lon", DEFAULT_LON, type=float)
    roofArea = request.args.get("roofArea", DEFAULT_ROOF_AREA, type=float)
    height = request.args.get("height", None, type=float)
    footprint_raw = request.args.get("footprint", None)
    footprint = None
    if footprint_raw:
        try:
            import json
            footprint = json.loads(footprint_raw)
        except Exception:
            footprint = None
    data = getGeoAnalysis(lat, lon, roofArea, footprint, height)
    return jsonify(data)


@api_router.route("/climate")
def apiClimate():
    lat = request.args.get("lat", DEFAULT_LAT, type=float)
    lon = request.args.get("lon", DEFAULT_LON, type=float)
    peakKw = request.args.get("peakKw", DEFAULT_PEAK_KW, type=float)
    data = getClimateAnalysis(lat, lon, peakKw)
    return jsonify(data)


@api_router.route("/climate/feasibility")
def apiClimateFeasibility():
    lat = request.args.get("lat", DEFAULT_LAT, type=float)
    lon = request.args.get("lon", DEFAULT_LON, type=float)
    data = checkClimateFeasibility(lat, lon)
    return jsonify(data)


@api_router.route("/symbiosis")
def apiSymbiosis():
    lat = request.args.get("lat", DEFAULT_LAT, type=float)
    lon = request.args.get("lon", DEFAULT_LON, type=float)
    consumption = request.args.get("consumption", DEFAULT_CONSUMPTION, type=float)
    data = getSymbiosisAnalysis(lat, lon, consumption)
    return jsonify(data)


@api_router.route("/regulatory")
def apiRegulatory():
    data = getRegulatoryInfo()
    return jsonify(data)


@api_router.route("/financial")
def apiFinancial():
    consumption = request.args.get("consumption", DEFAULT_CONSUMPTION, type=float)
    peakKw = request.args.get("peakKw", DEFAULT_PEAK_KW, type=float)
    batteryKwh = request.args.get("battery", 0, type=float)
    data = getFinancialAnalysis(consumption, peakKw, batteryKwh)
    return jsonify(data)
