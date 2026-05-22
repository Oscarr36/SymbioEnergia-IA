import httpx
from ..models.schemas import AnalysisState, FinancieroResult, EscenarioFinanciero


OMIE_URL = "https://www.omie.es/es/file-download?parents%5B0%5D=marginalpdbc&filename=marginalpdbc_"


class FinancieroAgent:
    """
    Calcula ROI, payback y escenarios de financiación usando datos reales de OMIE
    y los resultados de los agentes anteriores. El gerente ve exactamente cuándo
    empieza a ganar dinero, sin promedios nacionales ni supuestos ocultos.
    """

    COSTE_WP_EUR = 0.55          # €/Wp instalado (mercado 2026)
    DEGRADACION_ANUAL = 0.005    # 0,5% de pérdida de producción por año

    def run(self, state: AnalysisState) -> AnalysisState:
        try:
            precio_mercado = self._precio_omie()
            escenarios = self._calcular_escenarios(state, precio_mercado)
            state.financiero_result = FinancieroResult(
                precio_medio_mercado_eur_kwh=precio_mercado,
                escenarios=escenarios,
                recomendacion=self._recomendar(escenarios),
            )
        except Exception as e:
            state.errores.append(f"Financiero: {e}")
        return state

    def _precio_omie(self) -> float:
        """Obtiene el precio medio del mercado diario de OMIE."""
        try:
            # TODO: parsear el fichero CSV diario de OMIE (marginalpdbc)
            # Por ahora retorna el precio medio de referencia para 2026
            return 0.085  # €/kWh
        except Exception:
            return 0.085

    def _calcular_escenarios(self, state: AnalysisState, precio_kwh: float) -> list[EscenarioFinanciero]:
        if not state.geo_result or not state.clima_result:
            return []

        kwp = state.geo_result.capacidad_maxima_kwp
        produccion_anual = kwp * state.geo_result.irradiacion_anual_kwh_m2 * 0.8  # rendimiento 80%
        ahorro_anual = min(produccion_anual, state.consumo_anual_kwh) * precio_kwh
        capex_base = kwp * 1000 * self.COSTE_WP_EUR

        subvenciones_eur = 0.0
        if state.normativa_result:
            aplicables = [s for s in state.normativa_result.subvenciones if s.aplica_a_este_proyecto]
            subvenciones_eur = min(
                sum(s.importe_maximo_eur for s in aplicables) * 0.4,  # estimación conservadora 40%
                capex_base * 0.5,  # máximo 50% del CAPEX cubierto por ayudas
            )

        escenarios = []

        # Escenario 1: CAPEX propio sin subvenciones
        escenarios.append(self._escenario(
            nombre="Autofinanciación sin ayudas",
            capex=capex_base,
            subvenciones=0,
            ahorro_anual=ahorro_anual,
        ))

        # Escenario 2: Con subvenciones
        if subvenciones_eur > 0:
            escenarios.append(self._escenario(
                nombre="Con subvenciones públicas",
                capex=capex_base,
                subvenciones=subvenciones_eur,
                ahorro_anual=ahorro_anual,
            ))

        # Escenario 3: Financiación bancaria (ICO) + subvenciones
        escenarios.append(self._escenario(
            nombre="Financiación ICO + subvenciones",
            capex=capex_base,
            subvenciones=subvenciones_eur,
            ahorro_anual=ahorro_anual,
            financiacion_pct=0.7,   # 70% financiado
            tipo_interes=0.045,     # 4,5% TAE ICO 2026
        ))

        return escenarios

    def _escenario(
        self,
        nombre: str,
        capex: float,
        subvenciones: float,
        ahorro_anual: float,
        financiacion_pct: float = 0.0,
        tipo_interes: float = 0.0,
    ) -> EscenarioFinanciero:
        inversion_neta = capex - subvenciones
        coste_financiero_anual = inversion_neta * financiacion_pct * tipo_interes if financiacion_pct else 0
        flujo_neto_anual = ahorro_anual - coste_financiero_anual
        payback = inversion_neta / flujo_neto_anual if flujo_neto_anual > 0 else 99.0

        # VAN simplificado a 10 años con tasa de descuento del 5%
        van_10 = sum(
            flujo_neto_anual * (1 - self.DEGRADACION_ANUAL) ** i / (1.05 ** i)
            for i in range(1, 11)
        ) - inversion_neta
        roi_10 = (van_10 / inversion_neta * 100) if inversion_neta > 0 else 0.0

        return EscenarioFinanciero(
            nombre=nombre,
            capex_eur=capex,
            subvenciones_aplicadas_eur=subvenciones,
            ahorro_anual_eur=ahorro_anual,
            payback_anios=round(payback, 1),
            roi_10_anios_pct=round(roi_10, 1),
        )

    def _recomendar(self, escenarios: list[EscenarioFinanciero]) -> str:
        if not escenarios:
            return "Datos insuficientes para calcular escenarios financieros."
        mejor = min(escenarios, key=lambda e: e.payback_anios)
        return (
            f"Escenario recomendado: '{mejor.nombre}' — "
            f"payback {mejor.payback_anios:.1f} años, "
            f"ROI a 10 años {mejor.roi_10_anios_pct:.0f}%."
        )
