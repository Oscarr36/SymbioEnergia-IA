"""
Demo con datos reales del Polígono Industrial Teruel Norte.
Ejecutar: python examples/demo_teruel.py
"""
import os
from dotenv import load_dotenv

load_dotenv()

from symbioenergiaIA import SymbioEnergiaIA


def main():
    print("=== SymbioEnergia IA — Demo Polígono Industrial Teruel Norte ===\n")

    consultor = SymbioEnergiaIA()

    informe = consultor.analizar(
        ubicacion="Polígono Industrial Teruel Norte, Teruel, Aragón",
        consumo_anual_kwh=185_000,   # consumo industrial medio de la zona
    )

    print(informe.resumen())

    if informe.clima:
        print(f"\nClima:")
        print(f"  Horas de sol: {informe.clima.horas_sol_anuales:.0f} h/año")
        print(f"  Fotovoltaica viable: {informe.clima.fotovoltaica_viable}")
        print(f"  Justificación: {informe.clima.justificacion}")

    if informe.normativa:
        print(f"\nSubvenciones aplicables:")
        for s in informe.normativa.subvenciones:
            if s.aplica_a_este_proyecto:
                print(f"  · {s.nombre} — hasta {s.importe_maximo_eur:,.0f} €")
                print(f"    {s.plazo_solicitud}")

    if informe.financiero:
        print(f"\nEscenarios financieros:")
        for e in informe.financiero.escenarios:
            print(f"  · {e.nombre}")
            print(f"    CAPEX: {e.capex_eur:,.0f} € | Payback: {e.payback_anios} años | ROI 10a: {e.roi_10_anios_pct:.0f}%")
        print(f"\n  {informe.financiero.recomendacion}")

    if informe.simbiosis and informe.simbiosis.comunidad_energetica_viable:
        print(f"\nComunidad energética:")
        print(f"  {len(informe.simbiosis.empresas_compatibles)} empresa(s) compatible(s) en 5 km")
        print(f"  Ahorro adicional estimado: {informe.simbiosis.ahorro_adicional_pct:.1f}%")


if __name__ == "__main__":
    main()
