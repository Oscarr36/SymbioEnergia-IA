import math


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Distancia entre dos coordenadas geográficas en kilómetros."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlambda = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(dlambda / 2) ** 2
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def kwp_a_produccion_anual(kwp: float, horas_sol: float, rendimiento: float = 0.80) -> float:
    """Estimación de producción anual (kWh) de una instalación fotovoltaica."""
    return kwp * horas_sol * rendimiento


def payback(inversion: float, ahorro_anual: float) -> float:
    """Años necesarios para recuperar la inversión con ahorro constante."""
    if ahorro_anual <= 0:
        return float("inf")
    return inversion / ahorro_anual
