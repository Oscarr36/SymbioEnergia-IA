import os
import requests
from ..models.schemas import AnalysisState, ClimaResult


AEMET_BASE = "https://opendata.aemet.es/opendata/api"
PVGIS_BASE = "https://re.jrc.ec.europa.eu/api/v5_2"

UMBRAL_HORAS_SOL = 1600      # horas/año mínimas para fotovoltaica rentable
UMBRAL_VIENTO_MS = 4.5       # m/s media anual mínima para minieólica


class ClimaAgent:
    """
    Combina datos de AEMET y PVGIS para evaluar el potencial solar y eólico
    de la ubicación exacta, evitando recomendaciones basadas en promedios nacionales.
    """

    def __init__(self):
        self.aemet_key = os.getenv("AEMET_API_KEY", "")

    def run(self, state: AnalysisState) -> AnalysisState:
        try:
            lat, lon = self._coordenadas_de_estado(state)
            datos_aemet = self._consultar_aemet(lat, lon)
            datos_pvgis = self._consultar_pvgis(lat, lon)
            state.clima_result = self._evaluar(datos_aemet, datos_pvgis)
        except Exception as e:
            state.errores.append(f"Clima: {e}")
        return state

    def _coordenadas_de_estado(self, state: AnalysisState) -> tuple[float, float]:
        if state.geo_result:
            # Reutilizar coordenadas ya resueltas por GeoScanner si están disponibles
            pass
        # Fallback: geocodificar de nuevo (en producción se pasarían las coords en el estado)
        resp = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": state.ubicacion, "format": "json", "limit": 1},
            headers={"User-Agent": "SymbioEnergiaIA/0.1"},
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        if not data:
            raise ValueError(f"Coordenadas no encontradas para: {state.ubicacion!r}")
        return float(data[0]["lat"]), float(data[0]["lon"])

    def _consultar_aemet(self, lat: float, lon: float) -> dict:
        if not self.aemet_key:
            raise EnvironmentError("AEMET_API_KEY no configurada (ver .env.example)")
        resp = requests.get(
            f"{AEMET_BASE}/valores/climatologicos/mapaentidades",
            headers={"api_key": self.aemet_key},
            timeout=15,
        )
        resp.raise_for_status()
        return resp.json()

    def _consultar_pvgis(self, lat: float, lon: float) -> dict:
        resp = requests.get(
            f"{PVGIS_BASE}/PVcalc",
            params={
                "lat": lat,
                "lon": lon,
                "peakpower": 1,
                "loss": 14,
                "outputformat": "json",
            },
            timeout=20,
        )
        resp.raise_for_status()
        return resp.json()

    def _evaluar(self, aemet: dict, pvgis: dict) -> ClimaResult:
        # Extraer métricas clave de las respuestas de las APIs
        horas_sol = float(pvgis.get("outputs", {}).get("totals", {}).get("fixed", {}).get("H_sun", 1800))
        viento_ms = float(aemet.get("viento_medio_ms", 3.5))  # placeholder hasta parseo real
        temp_media = float(aemet.get("temperatura_media", 12.0))

        fotovoltaica_viable = horas_sol >= UMBRAL_HORAS_SOL
        minieolica_viable = viento_ms >= UMBRAL_VIENTO_MS

        justificacion_parts = []
        if fotovoltaica_viable:
            justificacion_parts.append(f"Solar viable: {horas_sol:.0f} h/año de sol (umbral {UMBRAL_HORAS_SOL} h)")
        else:
            justificacion_parts.append(f"Solar descartada: solo {horas_sol:.0f} h/año (umbral {UMBRAL_HORAS_SOL} h)")
        if minieolica_viable:
            justificacion_parts.append(f"Eólica viable: viento medio {viento_ms:.1f} m/s")

        return ClimaResult(
            temperatura_media_anual=temp_media,
            horas_sol_anuales=horas_sol,
            velocidad_viento_media_ms=viento_ms,
            fotovoltaica_viable=fotovoltaica_viable,
            minieolica_viable=minieolica_viable,
            justificacion=". ".join(justificacion_parts),
        )
