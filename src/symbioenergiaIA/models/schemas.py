from __future__ import annotations
from dataclasses import dataclass, field
from typing import Optional
from pydantic import BaseModel


# ── Resultados por agente ──────────────────────────────────────────────────────

class GeoScannerResult(BaseModel):
    superficie_util_m2: float
    inclinacion_grados: float
    orientacion: str                   # N, NE, E, SE, S, SO, O, NO
    irradiacion_anual_kwh_m2: float
    zonas_sombra_pct: float            # porcentaje de superficie en sombra
    capacidad_maxima_kwp: float


class ClimaResult(BaseModel):
    temperatura_media_anual: float
    horas_sol_anuales: float
    velocidad_viento_media_ms: float
    fotovoltaica_viable: bool
    minieolica_viable: bool
    justificacion: str


class EmpresaVecina(BaseModel):
    nombre: str | None
    distancia_km: float
    consumo_kwh: float
    perfil: str                        # "excedente_solar", "demanda_nocturna", etc.
    ahorro_estimado_pct: float


class SimbiosisResult(BaseModel):
    comunidad_energetica_viable: bool
    empresas_compatibles: list[EmpresaVecina] = []
    ahorro_adicional_pct: float
    riesgos_hria: list[str] = []       # riesgos identificados (HRIA integrado)


class Subvencion(BaseModel):
    nombre: str
    organismo: str
    importe_maximo_eur: float
    plazo_solicitud: str
    url_convocatoria: str
    aplica_a_este_proyecto: bool


class NormativaResult(BaseModel):
    subvenciones: list[Subvencion] = []
    normativa_aplicable: list[str] = []
    resumen: str


class EscenarioFinanciero(BaseModel):
    nombre: str
    capex_eur: float
    subvenciones_aplicadas_eur: float
    ahorro_anual_eur: float
    payback_anios: float
    roi_10_anios_pct: float


class FinancieroResult(BaseModel):
    precio_medio_mercado_eur_kwh: float
    escenarios: list[EscenarioFinanciero] = []
    recomendacion: str

    def filtrar_tecnologia(self, tecnologia: str) -> None:
        self.escenarios = [e for e in self.escenarios if tecnologia not in e.nombre.lower()]


# ── Estado del grafo LangGraph ─────────────────────────────────────────────────

@dataclass
class AnalysisState:
    ubicacion: str
    consumo_anual_kwh: float
    factura_path: Optional[str] = None

    geo_result: Optional[GeoScannerResult] = None
    clima_result: Optional[ClimaResult] = None
    simbiosis_result: Optional[SimbiosisResult] = None
    normativa_result: Optional[NormativaResult] = None
    financiero_result: Optional[FinancieroResult] = None

    informe: Optional["InformeEnergetico"] = None
    errores: list[str] = field(default_factory=list)


# ── Informe final ──────────────────────────────────────────────────────────────

class InformeEnergetico(BaseModel):
    ubicacion: str
    consumo_anual_kwh: float
    geo: Optional[GeoScannerResult] = None
    clima: Optional[ClimaResult] = None
    simbiosis: Optional[SimbiosisResult] = None
    normativa: Optional[NormativaResult] = None
    financiero: Optional[FinancieroResult] = None
    ods_impacto: dict[str, str] = {}

    @classmethod
    def from_state(cls, state: AnalysisState) -> "InformeEnergetico":
        return cls(
            ubicacion=state.ubicacion,
            consumo_anual_kwh=state.consumo_anual_kwh,
            geo=state.geo_result,
            clima=state.clima_result,
            simbiosis=state.simbiosis_result,
            normativa=state.normativa_result,
            financiero=state.financiero_result,
            ods_impacto={
                "ODS 7": "Energía asequible y no contaminante",
                "ODS 9": "Industria, innovación e infraestructura",
                "ODS 13": "Acción por el clima",
            },
        )

    def resumen(self) -> str:
        lines = [f"=== SymbioEnergia IA — {self.ubicacion} ==="]
        if self.clima:
            lines.append(f"Fotovoltaica viable: {self.clima.fotovoltaica_viable}")
        if self.financiero and self.financiero.escenarios:
            mejor = min(self.financiero.escenarios, key=lambda e: e.payback_anios)
            lines.append(f"Mejor escenario: {mejor.nombre} — payback {mejor.payback_anios:.1f} años")
        if self.normativa:
            aplicables = [s for s in self.normativa.subvenciones if s.aplica_a_este_proyecto]
            lines.append(f"Subvenciones aplicables: {len(aplicables)}")
        if self.simbiosis and self.simbiosis.comunidad_energetica_viable:
            lines.append(f"Comunidad energética viable: {len(self.simbiosis.empresas_compatibles)} empresa(s) compatibles")
        return "\n".join(lines)

    def exportar_pdf(self, ruta: str) -> None:
        # TODO: implementar con reportlab
        raise NotImplementedError("Exportación PDF en desarrollo")
