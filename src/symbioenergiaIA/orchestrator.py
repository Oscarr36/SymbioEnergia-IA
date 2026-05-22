from langgraph.graph import StateGraph, END
from .models.schemas import AnalysisState, InformeEnergetico
from .agents.geo_scanner import GeoScannerAgent
from .agents.clima import ClimaAgent
from .agents.simbiosis import SimbiosisAgent
from .agents.normativa import NormativaAgent
from .agents.financiero import FinancieroAgent


class SymbioEnergiaIA:
    """Orquestador principal: coordina los 5 agentes con LangGraph."""

    def __init__(self):
        self.geo_scanner = GeoScannerAgent()
        self.clima = ClimaAgent()
        self.simbiosis = SimbiosisAgent()
        self.normativa = NormativaAgent()
        self.financiero = FinancieroAgent()
        self._graph = self._build_graph()

    def _build_graph(self) -> StateGraph:
        graph = StateGraph(AnalysisState)

        # Nodos
        graph.add_node("geo_scanner", self.geo_scanner.run)
        graph.add_node("clima", self.clima.run)
        graph.add_node("simbiosis", self.simbiosis.run)
        graph.add_node("normativa", self.normativa.run)
        graph.add_node("financiero", self.financiero.run)
        graph.add_node("consolidar", self._consolidar)

        # Flujo: geo_scanner y clima en paralelo → simbiosis → normativa y financiero → consolidar
        graph.set_entry_point("geo_scanner")
        graph.add_edge("geo_scanner", "clima")
        graph.add_edge("clima", "simbiosis")
        graph.add_edge("simbiosis", "normativa")
        graph.add_edge("normativa", "financiero")
        graph.add_edge("financiero", "consolidar")
        graph.add_edge("consolidar", END)

        return graph.compile()

    def analizar(
        self,
        ubicacion: str,
        consumo_anual_kwh: float,
        factura_path: str | None = None,
    ) -> InformeEnergetico:
        estado_inicial = AnalysisState(
            ubicacion=ubicacion,
            consumo_anual_kwh=consumo_anual_kwh,
            factura_path=factura_path,
        )
        resultado = self._graph.invoke(estado_inicial)
        return resultado["informe"]

    def _consolidar(self, state: AnalysisState) -> AnalysisState:
        """Verifica coherencia entre agentes antes de generar el informe final."""
        # Si clima descartó fotovoltaica, financiero no debe calcular ROI de placas
        if state.clima_result and not state.clima_result.fotovoltaica_viable:
            if state.financiero_result:
                state.financiero_result.filtrar_tecnologia("fotovoltaica")

        state.informe = InformeEnergetico.from_state(state)
        return state
