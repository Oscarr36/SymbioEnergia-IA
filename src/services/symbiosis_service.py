import random


def findNearbyCompanies(latitude: float, longitude: float, radiusKm: int = 5):
    companies = [
        {
            "name": "Metalurgias Teruel SL",
            "distance": round(random.uniform(0.5, 4.5), 1),
            "sector": "Metalurgia",
            "monthlyConsumptionKwh": round(random.uniform(80000, 250000), 0),
            "hasSolar": random.choice([True, False]),
            "peakHours": random.choice(["08:00-16:00", "10:00-18:00", "06:00-14:00"]),
        },
        {
            "name": "Logistica Norte SA",
            "distance": round(random.uniform(0.5, 4.5), 1),
            "sector": "Logística",
            "monthlyConsumptionKwh": round(random.uniform(60000, 200000), 0),
            "hasSolar": random.choice([True, False]),
            "peakHours": random.choice(["08:00-16:00", "10:00-18:00", "06:00-14:00"]),
        },
        {
            "name": "Alimentacion Aragonesa SL",
            "distance": round(random.uniform(0.5, 4.5), 1),
            "sector": "Alimentación",
            "monthlyConsumptionKwh": round(random.uniform(50000, 180000), 0),
            "hasSolar": random.choice([True, False]),
            "peakHours": random.choice(["08:00-16:00", "10:00-18:00", "06:00-14:00"]),
        },
        {
            "name": "Plastico Industrial Zaragoza",
            "distance": round(random.uniform(0.5, 4.5), 1),
            "sector": "Plásticos",
            "monthlyConsumptionKwh": round(random.uniform(70000, 220000), 0),
            "hasSolar": random.choice([True, False]),
            "peakHours": random.choice(["08:00-16:00", "10:00-18:00", "06:00-14:00"]),
        },
    ]
    return companies


def calculateSymbiosisSavings(companies: list, monthlyConsumptionKwh: float):
    complementaryCount = sum(
        1 for c in companies
        if c["peakHours"] != "08:00-16:00" and c["monthlyConsumptionKwh"] < 150000
    )
    baseSaving = round(monthlyConsumptionKwh * 0.15, 0)
    synergyBonus = round(baseSaving * 0.3 * complementaryCount, 0)
    return {
        "compatibleCompanies": complementaryCount,
        "monthlySavingKwh": round(baseSaving + synergyBonus, 0),
        "monthlySavingEur": round((baseSaving + synergyBonus) * 0.12, 0),
        "annualSavingEur": round((baseSaving + synergyBonus) * 0.12 * 12, 0),
        "companies": companies,
    }
