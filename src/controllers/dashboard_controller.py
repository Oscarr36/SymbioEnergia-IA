from src.services.lidar_service import getShadowAnalysis
from src.services.climate_service import getClimateData
from src.services.financial_service import calculateROI, getEnergyPriceForecast
from src.services.symbiosis_service import findNearbyCompanies, calculateSymbiosisSavings
from src.services.regulatory_service import getActiveSubventions


def getDashboardData(latitude: float, longitude: float, monthlyConsumptionKwh: float):
    climate = getClimateData(latitude, longitude)
    solarAnalysis = getShadowAnalysis(latitude, longitude)
    priceForecast = getEnergyPriceForecast()

    solarRecommended = climate["pvRecommended"]
    currentAnnualCost = monthlyConsumptionKwh * 12 * priceForecast["currentPrice"]

    if solarRecommended:
        optimalKw = round(solarAnalysis["optimalPanelArea"] * 0.15, 1)
        productionKwh = round(optimalKw * climate["annualIrradiation"] / 1000 * 0.85, 0)
        annualSaving = round(productionKwh * priceForecast["currentPrice"], 0)
        installationCost = calculateInstallation(optimalKw)
        grant = 50000
        financial = calculateROI(installationCost, annualSaving, grant)
    else:
        optimalKw = 0
        productionKwh = 0
        annualSaving = 0
        financial = None

    nearbyCompanies = findNearbyCompanies(latitude, longitude)
    symbiosis = calculateSymbiosisSavings(nearbyCompanies, monthlyConsumptionKwh)

    subventions = getActiveSubventions()

    return {
        "company": {
            "monthlyConsumptionKwh": monthlyConsumptionKwh,
            "annualCostEur": round(currentAnnualCost, 0),
        },
        "climate": {
            "annualIrradiation": climate["annualIrradiation"],
            "pvRecommended": climate["pvRecommended"],
            "temperature": climate["averageTemperature"],
        },
        "roof": {
            "optimalPanelArea": solarAnalysis["optimalPanelArea"],
            "sunHours": solarAnalysis["sunHoursPerDay"],
            "shadedPercentage": solarAnalysis["shadedPercentage"],
        },
        "solar": {
            "optimalKw": optimalKw,
            "productionKwh": productionKwh,
            "annualSavingEur": annualSaving,
        },
        "financial": financial or {
            "annualSaving": 0,
            "paybackYears": 0,
            "roiPercentage": 0,
        },
        "symbiosis": {
            "compatibleCompanies": symbiosis["compatibleCompanies"],
            "annualSavingEur": symbiosis["annualSavingEur"],
        },
        "subventions": [
            {
                "name": sub["name"],
                "maxAmount": sub["maxAmount"],
                "daysRemaining": sub["daysRemaining"],
            }
            for sub in subventions[:2]
        ],
        "energyPriceForecast": priceForecast,
    }


def calculateInstallation(powerKw: float):
    return round(powerKw * 850 + powerKw * 850 * 0.15, 0)
