from src.services.symbiosis_service import findNearbyCompanies, calculateSymbiosisSavings


def getSymbiosisAnalysis(latitude: float, longitude: float, monthlyConsumptionKwh: float):
    companies = findNearbyCompanies(latitude, longitude)
    savings = calculateSymbiosisSavings(companies, monthlyConsumptionKwh)

    return {
        "yourCompany": {
            "latitude": latitude,
            "longitude": longitude,
            "monthlyConsumptionKwh": monthlyConsumptionKwh,
        },
        "savings": savings,
        "radiusKm": 5,
        "regulation": "Real Decreto-ley 7/2026 - Autoconsumo compartido en radio de 5 km",
        "mapCenter": {"lat": latitude, "lng": longitude},
    }
