import os, requests

AEMET_BASE = "https://opendata.aemet.es/opendata/api"
PVGIS_BASE = "https://re.jrc.ec.europa.eu/api/v5_2"

def get_climate(lat: float, lon: float) -> dict:
    # TODO: consultar AEMET y PVGIS y devolver datos climáticos
    raise NotImplementedError
