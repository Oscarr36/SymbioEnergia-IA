from ..models.schemas import AnalysisState, SimbiosisResult, EmpresaVecina

RADIO_MAXIMO_KM = 5.0   # RD-ley 7/2026: amplía de 500 m a 5 km


class SimbiosisAgent:
    """
    Aplica el RD-ley 7/2026 para detectar empresas vecinas con perfiles de consumo
    complementarios y proponer comunidades energéticas que reducen el coste para todos.

    También realiza la evaluación HRIA integrada: antes de proponer una comunidad,
    verifica que la instalación no genere impactos negativos sobre terceros.
    """

    def run(self, state: AnalysisState) -> AnalysisState:
        try:
            vecinas = self._buscar_empresas_vecinas(state)
            compatibles = self._filtrar_compatibles(vecinas, state.consumo_anual_kwh)
            riesgos = self._evaluar_hria(compatibles, state)
            state.simbiosis_result = SimbiosisResult(
                comunidad_energetica_viable=len(compatibles) > 0,
                empresas_compatibles=compatibles,
                ahorro_adicional_pct=self._calcular_ahorro(compatibles),
                riesgos_hria=riesgos,
            )
        except Exception as e:
            state.errores.append(f"Simbiosis: {e}")
        return state

    def _buscar_empresas_vecinas(self, state: AnalysisState) -> list[dict]:
        """
        Consulta fuentes abiertas (Catastro, SIGPAC, registro mercantil público)
        para identificar empresas industriales en un radio de 5 km.
        """
        # TODO: integrar con API del Catastro y datos de consumo agregados
        #       disponibles en el portal de datos abiertos de REE / IDAE
        return []

    def _filtrar_compatibles(self, vecinas: list[dict], consumo_propio: float) -> list[EmpresaVecina]:
        """
        Filtra empresas con perfiles de consumo complementarios al propio.
        Ejemplo: una empresa con excedente solar de día + vecina con consumo nocturno.
        """
        compatibles = []
        for v in vecinas:
            if self._son_complementarios(consumo_propio, v):
                compatibles.append(EmpresaVecina(
                    nombre=v.get("nombre"),
                    distancia_km=v["distancia_km"],
                    consumo_kwh=v["consumo_kwh"],
                    perfil=v["perfil"],
                    ahorro_estimado_pct=v.get("ahorro_pct", 8.0),
                ))
        return compatibles

    def _son_complementarios(self, consumo_propio: float, vecina: dict) -> bool:
        perfiles_compatibles = {
            "excedente_solar": ["demanda_nocturna", "consumo_continuo"],
            "demanda_nocturna": ["excedente_solar", "produccion_solar"],
            "consumo_punta_manana": ["consumo_punta_tarde"],
        }
        perfil_vecina = vecina.get("perfil", "")
        return perfil_vecina in perfiles_compatibles.get("consumo_continuo", [])

    def _calcular_ahorro(self, compatibles: list[EmpresaVecina]) -> float:
        if not compatibles:
            return 0.0
        return sum(e.ahorro_estimado_pct for e in compatibles) / len(compatibles)

    def _evaluar_hria(self, compatibles: list[EmpresaVecina], state: AnalysisState) -> list[str]:
        """
        Evaluación HRIA integrada (no como trámite final, sino como filtro de diseño).
        Identifica posibles impactos negativos antes de emitir la recomendación.
        """
        riesgos = []

        if state.clima_result and state.clima_result.minieolica_viable:
            riesgos.append(
                "Verificar que aerogeneradores no superen límites de ruido en zonas residenciales próximas (RD 1367/2007)"
            )

        if state.geo_result and state.geo_result.zonas_sombra_pct < 10:
            pass  # sin riesgo de sombras sobre vecinos

        for empresa in compatibles:
            if empresa.distancia_km < 0.5:
                riesgos.append(
                    f"Empresa vecina a {empresa.distancia_km:.1f} km — verificar impacto visual de la instalación"
                )

        return riesgos
