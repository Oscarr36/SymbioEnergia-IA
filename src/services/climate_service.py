import random


def getClimateData(latitude: float, longitude: float):
    return {
        "location": {"lat": latitude, "lon": longitude},
        "annualIrradiation": round(random.uniform(1400, 2200), 0),
        "averageTemperature": round(random.uniform(12, 18), 1),
        "cloudCoverPercentage": round(random.uniform(30, 55), 0),
        "windSpeedMs": round(random.uniform(2.5, 6.0), 1),
        "pvRecommended": True,
        "windRecommended": random.choice([True, False]),
        "monthlyData": [
            {
                "month": m,
                "irradiation": round(random.uniform(80, 250), 0),
                "temperature": round(random.uniform(5, 32), 1),
                "windSpeed": round(random.uniform(2, 7), 1),
            }
            for m in ["Ene", "Feb", "Mar", "Abr", "May", "Jun",
                       "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
        ],
    }


def getPVGISEstimation(latitude: float, longitude: float, peakPowerKw: float):
    return {
        "peakPowerKw": peakPowerKw,
        "annualProductionKwh": round(peakPowerKw * random.uniform(1200, 1800), 0),
        "performanceRatio": round(random.uniform(0.75, 0.85), 2),
        "monthlyProduction": [
            {"month": m, "kwh": round(random.uniform(80, 220) * peakPowerKw, 0)}
            for m in ["Ene", "Feb", "Mar", "Abr", "May", "Jun",
                       "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
        ],
    }
