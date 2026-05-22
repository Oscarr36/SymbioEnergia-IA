from src.services import financial_service

def calculate_financial(lat: float, lon: float, kwh_annual: float) -> dict:
    # TODO: llamar a financial_service.calculate_roi(lat, lon, kwh_annual)
    return {"status": "not_implemented", "lat": lat, "lon": lon, "kwh": kwh_annual}
