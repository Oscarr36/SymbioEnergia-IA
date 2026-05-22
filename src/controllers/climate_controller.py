from src.services.lidar_service import getClimateData, getPVGISEstimation

def getClimateAnalysis(latitude: float, longitude: float, peakPowerKw: float = 50):
    climate = getClimateData(latitude, longitude)
    pvgis = getPVGISEstimation(latitude, longitude, peakPowerKw)
    return {
        "climateSummary": climate,
        "pvProduction": pvgis,
        "recommendation": "solar" if climate["pvRecommended"] else "wind",
    }

def checkClimateFeasibility(latitude: float, longitude: float):
    climate = getClimateData(latitude, longitude)
    solar_feasible = (
        climate["annualIrradiation"] > 1400
        and climate["cloudCoverPercentage"] < 50
    )
    wind_feasible = climate["windSpeedMs"] > 4.0
    return {
        "solarFeasible": solar_feasible,
        "windFeasible": wind_feasible,
        "solarReason": "Irradiación anual suficiente" if solar_feasible else "Nubosidad o irradiación insuficiente",
        "windReason": "Viento consistente" if wind_feasible else "Velocidad de viento insuficiente",
    }
