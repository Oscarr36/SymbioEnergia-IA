# DISEÑO PARA REUTILIZACIÓN — cómo adaptar este servicio a otra comunidad autónoma:
# 1. Cambia BOLETIN_URL por la URL del boletín oficial de tu CCAA (p.ej. BOCM para Madrid,
#    DOGC para Cataluña, BOJA para Andalucía…).
# 2. Actualiza SUBSIDIOS_REGIONALES con las convocatorias abiertas de tu región.
# 3. El resto del código (llamada a BOE estatal + IDAE) es común a todas las CCAA.

BOE_BASE = "https://www.boe.es/api/legislacion"
IDAE_BASE = "https://www.idae.es/ayudas-y-financiacion"

# Aragón — sustituye por el boletín de tu comunidad autónoma
BOLETIN_URL = "https://www.boa.aragon.es"

SUBSIDIOS_REGIONALES = [
    {"nombre": "STEP Aragón", "importe_max": 500_000, "fuente": "BOA"},
    {"nombre": "MOVES III", "importe_max": None, "fuente": "BOE"},
    {"nombre": "ICO Empresas y Emprendedores", "importe_max": None, "fuente": "ICO"},
]


def get_subsidies(lat: float, lon: float) -> dict:
    # TODO: scraper BOE/BOA/IDAE — filtrar convocatorias abiertas por coordenada
    raise NotImplementedError
