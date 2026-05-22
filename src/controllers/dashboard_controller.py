def get_dashboard_data() -> dict:
    """
    Agrega KPIs históricos y del estado actual para el dashboard principal de SymbioEnergia IA.
    Representa estadísticas acumuladas en polígonos de Aragón (Teruel, Huesca, Zaragoza).
    """
    return {
        "status": "success",
        "total_companies_analyzed": 142,
        "total_solar_potential_mwp": 48.7,
        "co2_emissions_saved_tons_year": 12450,
        "active_sharing_communities": 18,
        "step_aragon_funds_granted_eur": 3840000.0,
        "regional_transition_score_percent": 68.5,
        "top_performing_polygon": "Polígono Teruel Norte"
    }

