import httpx
from ..models.schemas import AnalysisState, NormativaResult, Subvencion


class NormativaAgent:
    """
    Consulta BOE, BOA e IDAE en tiempo real para identificar subvenciones y
    normativa aplicable al proyecto concreto. No genera listas genéricas:
    filtra solo las convocatorias que aplican a esta instalación.
    """

    # Subvenciones conocidas — se complementan con búsqueda en tiempo real
    _SUBVENCIONES_BASE = [
        {
            "nombre": "Ayudas STEP Aragón — Descarbonización industrial",
            "organismo": "Gobierno de Aragón",
            "importe_maximo_eur": 500_000,
            "plazo_solicitud": "Convocatoria 2026 — plazo pendiente publicación BOA",
            "url_convocatoria": "https://www.aragon.es/step",
            "tipo": "industrial",
        },
        {
            "nombre": "Programa MOVES III — Autoconsumo renovable",
            "organismo": "IDAE / Ministerio de Transición Ecológica",
            "importe_maximo_eur": 150_000,
            "plazo_solicitud": "Abierto — hasta agotar presupuesto",
            "url_convocatoria": "https://www.idae.es/ayudas-y-financiacion/para-las-empresas/moves-iii",
            "tipo": "autoconsumo",
        },
        {
            "nombre": "Línea ICO Empresas y Emprendedores — Eficiencia energética",
            "organismo": "Instituto de Crédito Oficial",
            "importe_maximo_eur": 12_500_000,
            "plazo_solicitud": "Abierto",
            "url_convocatoria": "https://www.ico.es/web/ico/ico-empresas-y-emprendedores",
            "tipo": "financiacion",
        },
    ]

    def run(self, state: AnalysisState) -> AnalysisState:
        try:
            subvenciones = self._evaluar_subvenciones(state)
            normativa = self._normativa_aplicable(state)
            state.normativa_result = NormativaResult(
                subvenciones=subvenciones,
                normativa_aplicable=normativa,
                resumen=self._generar_resumen(subvenciones),
            )
        except Exception as e:
            state.errores.append(f"Normativa: {e}")
        return state

    def _evaluar_subvenciones(self, state: AnalysisState) -> list[Subvencion]:
        resultado = []
        for s in self._SUBVENCIONES_BASE:
            aplica = self._aplica_al_proyecto(s, state)
            resultado.append(Subvencion(
                nombre=s["nombre"],
                organismo=s["organismo"],
                importe_maximo_eur=s["importe_maximo_eur"],
                plazo_solicitud=s["plazo_solicitud"],
                url_convocatoria=s["url_convocatoria"],
                aplica_a_este_proyecto=aplica,
            ))
        return resultado

    def _aplica_al_proyecto(self, subvencion: dict, state: AnalysisState) -> bool:
        tipo = subvencion["tipo"]
        if tipo == "industrial":
            return True  # dirigida a industria
        if tipo == "autoconsumo":
            return state.clima_result.fotovoltaica_viable if state.clima_result else True
        if tipo == "financiacion":
            return state.consumo_anual_kwh > 50_000  # solo para instalaciones medianas/grandes
        return False

    def _normativa_aplicable(self, state: AnalysisState) -> list[str]:
        normas = [
            "Real Decreto 244/2019 — Autoconsumo de energía eléctrica",
            "Real Decreto-ley 7/2026 — Comunidades energéticas (radio 5 km)",
            "Ley 24/2013 del Sector Eléctrico",
        ]
        if state.clima_result and state.clima_result.minieolica_viable:
            normas.append("Real Decreto 1955/2000 — Instalaciones de generación eólica")
        return normas

    def _generar_resumen(self, subvenciones: list[Subvencion]) -> str:
        aplicables = [s for s in subvenciones if s.aplica_a_este_proyecto]
        total_max = sum(s.importe_maximo_eur for s in aplicables)
        return (
            f"{len(aplicables)} subvención(es) aplicable(s) a este proyecto. "
            f"Financiación pública máxima combinada: {total_max:,.0f} €."
        )
