from src.services.financial_service import (
    calculateROI,
    calculateInstallationCost,
    getEnergyPriceForecast,
)
from src.services.regulatory_service import getActiveSubventions


def getFinancialAnalysis(
    monthlyConsumptionKwh: float,
    peakPowerKw: float,
    batteryKwh: float = 0,
):
    costForecast = getEnergyPriceForecast()
    installationCost = calculateInstallationCost(peakPowerKw, batteryKwh)
    subventions = getActiveSubventions()
    maxGrant = max(sub["maxAmount"] for sub in subventions)
    grantAmount = min(maxGrant, installationCost * 0.3)
    annualProductionKwh = peakPowerKw * 1500
    currentPrice = costForecast["currentPrice"]
    annualSaving = round(annualProductionKwh * currentPrice, 0)
    financial = calculateROI(installationCost, annualSaving, grantAmount)

    scenarios = []
    for grantPct in [0, 15, 30]:
        grant = round(installationCost * grantPct / 100, 0)
        scenarios.append({
            "label": f"{grantPct}% subvención",
            "grant": grant,
            **calculateROI(installationCost, annualSaving, grant),
        })

    return {
        "installation": {
            "peakPowerKw": peakPowerKw,
            "batteryKwh": batteryKwh,
            "installationCost": installationCost,
        },
        "financial": financial,
        "scenarios": scenarios,
        "priceForecast": costForecast,
        "recommendedGrant": subventions[0],
    }
