import math


def calculateROI(
    installationCostEur: float,
    annualSavingEur: float,
    grantEur: float,
    annualMaintenanceEur: float = 300,
    years: int = 20,
):
    netInvestment = installationCostEur - grantEur
    netAnnualSaving = annualSavingEur - annualMaintenanceEur
    paybackYears = round(netInvestment / netAnnualSaving, 1) if netAnnualSaving > 0 else 999

    cashflow = []
    cumulative = -netInvestment
    for year in range(years + 1):
        if year == 0:
            cashflow.append({"year": year, "cashflow": -netInvestment, "cumulative": -netInvestment})
        else:
            cumulative += netAnnualSaving
            cashflow.append({
                "year": year,
                "cashflow": round(netAnnualSaving, 0),
                "cumulative": round(cumulative, 0),
            })

    totalBenefit = round(cumulative, 0)
    roi = round((totalBenefit - netInvestment) / netInvestment * 100, 1) if netInvestment > 0 else 0

    return {
        "netInvestment": round(netInvestment, 0),
        "annualSaving": round(netAnnualSaving, 0),
        "paybackYears": paybackYears,
        "totalBenefitYears": totalBenefit,
        "roiPercentage": roi,
        "grantAmount": round(grantEur, 0),
        "cashflowProjection": cashflow,
    }


def calculateInstallationCost(peakPowerKw: float, batteryKwh: float = 0):
    panelCost = peakPowerKw * 850
    batteryCost = batteryKwh * 350
    installation = panelCost * 0.15
    return round(panelCost + batteryCost + installation, 0)


def getEnergyPriceForecast():
    return {
        "currentPrice": 0.12,
        "forecast": [
            {"year": 2026, "price": 0.12},
            {"year": 2027, "price": 0.13},
            {"year": 2028, "price": 0.14},
            {"year": 2029, "price": 0.15},
            {"year": 2030, "price": 0.16},
        ],
    }
