import requests
from ..models.schemas import AnalysisState, GeoScannerResult


PNOA_WCS_URL = "https://servicios.idee.es/wcs-inspire/mdt"


class GeoScannerAgent:
    """
    Descarga datos LiDAR del PNOA (IGN), modela la cubierta en 3D y calcula
    la irradiación solar real hora a hora para la ubicación dada.
    """

    def run(self, state: AnalysisState) -> AnalysisState:
        try:
            coords = self._geocodificar(state.ubicacion)
            lidar_data = self._descargar_lidar(coords)
            result = self._analizar_cubierta(lidar_data, coords)
            state.geo_result = result
        except Exception as e:
            state.errores.append(f"GeoScanner: {e}")
        return state

    def _geocodificar(self, ubicacion: str) -> tuple[float, float]:
        """Convierte dirección/descripción a coordenadas usando la API de Nominatim."""
        resp = requests.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": ubicacion, "format": "json", "limit": 1},
            headers={"User-Agent": "SymbioEnergiaIA/0.1"},
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        if not data:
            raise ValueError(f"No se pudo geocodificar: {ubicacion!r}")
        return float(data[0]["lat"]), float(data[0]["lon"])

    def _descargar_lidar(self, coords: tuple[float, float]) -> bytes:
        """Descarga la nube de puntos LiDAR del PNOA para el bounding box de la parcela."""
        lat, lon = coords
        delta = 0.001  # ~100m de radio
        bbox = f"{lon - delta},{lat - delta},{lon + delta},{lat + delta}"
        resp = requests.get(
            PNOA_WCS_URL,
            params={
                "SERVICE": "WCS",
                "VERSION": "2.0.1",
                "REQUEST": "GetCoverage",
                "COVERAGEID": "Elevacion4258_5",
                "BBOX": bbox,
                "CRS": "EPSG:4258",
                "FORMAT": "image/tiff",
            },
            timeout=60,
        )
        resp.raise_for_status()
        return resp.content

    def _analizar_cubierta(self, lidar_data: bytes, coords: tuple[float, float]) -> GeoScannerResult:
        """
        Analiza la nube de puntos para extraer geometría de cubierta e irradiación.
        Implementación completa con open3d y laspy pendiente (ver docs/architecture.md).
        """
        # TODO: parsear lidar_data con laspy, modelar en 3D con open3d,
        #       calcular sombras y proyectar irradiación con PVGIS.
        raise NotImplementedError("Análisis LiDAR en implementación — ver issue #1")
