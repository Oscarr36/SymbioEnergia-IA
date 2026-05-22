import pytest
from symbioenergiaIA.models.schemas import AnalysisState, ClimaResult
from symbioenergiaIA.utils.helpers import haversine_km, payback


def test_haversine_zaragoza_teruel():
    # Zaragoza → Teruel ≈ 170 km
    dist = haversine_km(41.6488, -0.8891, 40.3456, -1.1065)
    assert 160 < dist < 180


def test_payback_basico():
    assert payback(10_000, 2_000) == pytest.approx(5.0)


def test_payback_sin_ahorro():
    assert payback(10_000, 0) == float("inf")


def test_clima_result_fotovoltaica_viable():
    result = ClimaResult(
        temperatura_media_anual=13.0,
        horas_sol_anuales=1900,
        velocidad_viento_media_ms=3.0,
        fotovoltaica_viable=True,
        minieolica_viable=False,
        justificacion="Solar viable: 1900 h/año",
    )
    assert result.fotovoltaica_viable is True
    assert result.minieolica_viable is False


def test_analysis_state_inicial():
    state = AnalysisState(
        ubicacion="Polígono Industrial Teruel Norte",
        consumo_anual_kwh=185_000,
    )
    assert state.geo_result is None
    assert state.informe is None
    assert state.errores == []
