import math
from datetime import datetime

MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun",
          "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
MONTH_DAYS = [15, 45, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349]


def _solar_declination(day: int) -> float:
    return 23.45 * math.sin(math.radians(360 / 365 * (day - 81)))


def _sun_hours(lat: float, day: int) -> float:
    decl = _solar_declination(day)
    lat_r = math.radians(lat)
    dec_r = math.radians(decl)
    cos_h = -math.tan(lat_r) * math.tan(dec_r)
    if cos_h < -1:
        return 24
    if cos_h > 1:
        return 0
    return 2 * math.degrees(math.acos(cos_h)) / 15


def _extraterrestrial_daily(lat: float, day: int) -> float:
    decl = _solar_declination(day)
    lat_r = math.radians(lat)
    dec_r = math.radians(decl)
    Gsc = 1.367
    dr = 1 + 0.033 * math.cos(math.radians(360 * day / 365))
    ws = math.acos(-math.tan(lat_r) * math.tan(dec_r))
    G0 = 24 / math.pi * Gsc * dr * (
        ws * math.sin(lat_r) * math.sin(dec_r)
        + math.cos(lat_r) * math.cos(dec_r) * math.sin(ws)
    )
    return G0


def _clearness_index(lat: float, day: int) -> float:
    base = 0.45 + 0.15 * math.sin(math.radians((day - 80) * 1.8))
    lat_factor = 1.0 - abs(lat - 40) * 0.005
    return max(0.30, min(0.72, base * lat_factor))


def _monthly_irradiance(lat: float) -> list:
    result = []
    for i, day in enumerate(MONTH_DAYS):
        G0 = _extraterrestrial_daily(lat, day)
        kt = _clearness_index(lat, day)
        G_month = G0 * kt
        result.append({"month": MONTHS[i], "kwhPerM2": round(G_month, 1)})
    return result


def _avg_temperature(lat: float, month_idx: int) -> float:
    base_temp = [6, 8, 11, 14, 18, 23, 27, 26, 22, 17, 11, 7]
    lat_offset = (40 - lat) * 0.6
    return base_temp[month_idx] + lat_offset


def _wind_speed(lat: float, month_idx: int) -> float:
    valley = [3.5, 3.8, 4.2, 4.0, 3.5, 3.2, 3.0, 3.0, 3.2, 3.8, 4.0, 3.8]
    base = valley[month_idx]
    lat_factor = 1.0 + max(0, lat - 40) * 0.03
    return round(base * lat_factor, 1)


def getBuildingMesh(latitude: float, longitude: float, roofAreaM2: float,
                    footprint_coords: list = None, height: float = None):
    if footprint_coords and len(footprint_coords) >= 3:
        coords = [[lon, lat] for lat, lon in footprint_coords]
        coords.append(coords[0])
        b_height = height or 6.0
        features = [{
            "type": "Feature",
            "properties": {
                "name": "Edificio seleccionado",
                "height": b_height,
                "roofArea": roofAreaM2,
                "latitude": latitude,
                "longitude": longitude,
            },
            "geometry": {
                "type": "Polygon",
                "coordinates": [coords],
            },
        }]
        return {"type": "FeatureCollection", "features": features}

    half = math.sqrt(roofAreaM2) / 2
    dlat = half * 0.000008
    dlon = half * 0.000008 / math.cos(math.radians(latitude))
    return {
        "type": "FeatureCollection",
        "features": [{
            "type": "Feature",
            "properties": {
                "name": "Nave Industrial",
                "height": round(6 + (roofAreaM2 / 500) * 1.5, 1),
                "roofArea": roofAreaM2,
                "latitude": latitude,
                "longitude": longitude,
            },
            "geometry": {
                "type": "Polygon",
                "coordinates": [[
                    [longitude - dlon, latitude - dlat],
                    [longitude + dlon, latitude - dlat],
                    [longitude + dlon, latitude + dlat],
                    [longitude - dlon, latitude + dlat],
                    [longitude - dlon, latitude - dlat],
                ]],
            },
        }],
    }


def getShadowAnalysis(latitude: float, longitude: float, roofAreaM2: float = 800):
    monthly = _monthly_irradiance(latitude)
    sun_hours = [_sun_hours(latitude, d) for d in MONTH_DAYS]
    avg_sun = round(sum(sun_hours) / len(sun_hours), 1)
    avg_irrad = sum(m["kwhPerM2"] for m in monthly) / len(monthly)

    irrad_factor = max(0, (avg_irrad - 100) / 200)
    shade_pct = round(15 - irrad_factor * 8 + abs(latitude - 40) * 0.8, 1)
    shade_pct = max(5, min(40, shade_pct))

    optimal_area = round(roofAreaM2 * (0.5 + irrad_factor * 0.3), 0)
    optimal_area = max(50, min(roofAreaM2 * 0.9, optimal_area))

    return {
        "locationName": f"Ubicación ({latitude:.4f}, {longitude:.4f})",
        "latitude": latitude,
        "longitude": longitude,
        "sunHoursPerDay": avg_sun,
        "shadedPercentage": shade_pct,
        "optimalPanelArea": optimal_area,
        "monthlyIrradiance": monthly,
        "monthlySunHours": [
            {"month": MONTHS[i], "hours": round(_sun_hours(latitude, MONTH_DAYS[i]), 1)}
            for i in range(12)
        ],
    }


def getClimateData(latitude: float, longitude: float):
    monthly_irrad = _monthly_irradiance(latitude)
    annual_irrad = sum(m["kwhPerM2"] for m in monthly_irrad)
    avg_temp = sum(_avg_temperature(latitude, i) for i in range(12)) / 12
    avg_cloud = round(35 + abs(latitude - 40) * 1.5 + abs(longitude + 3) * 0.5, 0)
    avg_cloud = max(20, min(65, avg_cloud))
    avg_wind = sum(_wind_speed(latitude, i) for i in range(12)) / 12

    return {
        "location": {"lat": latitude, "lon": longitude},
        "annualIrradiation": round(annual_irrad, 0),
        "averageTemperature": round(avg_temp, 1),
        "cloudCoverPercentage": round(avg_cloud, 0),
        "windSpeedMs": round(avg_wind, 1),
        "pvRecommended": annual_irrad > 1400 and avg_cloud < 50,
        "windRecommended": avg_wind > 4.0,
        "monthlyData": [
            {
                "month": MONTHS[i],
                "irradiation": monthly_irrad[i]["kwhPerM2"],
                "temperature": round(_avg_temperature(latitude, i), 1),
                "windSpeed": _wind_speed(latitude, i),
            }
            for i in range(12)
        ],
    }


def getPVGISEstimation(latitude: float, longitude: float, peakPowerKw: float):
    monthly_irrad = _monthly_irradiance(latitude)
    annual_irrad = sum(m["kwhPerM2"] for m in monthly_irrad)
    pr = round(0.75 + (annual_irrad / 2000) * 0.08, 2)
    pr = min(0.86, max(0.72, pr))
    annual_kwh = round(peakPowerKw * annual_irrad * pr, 0)

    return {
        "peakPowerKw": peakPowerKw,
        "annualProductionKwh": annual_kwh,
        "performanceRatio": pr,
        "monthlyProduction": [
            {
                "month": m["month"],
                "kwh": round(peakPowerKw * m["kwhPerM2"] * pr, 0),
            }
            for m in monthly_irrad
        ],
    }
