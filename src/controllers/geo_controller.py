from src.services import lidar_service

def get_geo_analysis(lat: float, lon: float) -> dict:
    """
    Retorna el informe tridimensional de cubierta del Agente Geo delegando en lidar_service.
    """
    try:
        return lidar_service.analyze_roof(lat, lon)
    except Exception as e:
        return {"status": "error", "message": str(e), "lat": lat, "lon": lon}
