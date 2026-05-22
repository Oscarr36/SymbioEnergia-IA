from src.services import symbiosis_service

def find_symbiosis(lat: float, lon: float) -> dict:
    """
    Retorna el informe del Agente Simbiosis (Comunidades Energéticas y HRIA) delegando en symbiosis_service.
    """
    try:
        return symbiosis_service.find_compatible_companies(lat, lon)
    except Exception as e:
        return {"status": "error", "message": str(e), "lat": lat, "lon": lon}
