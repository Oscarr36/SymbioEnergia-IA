# SymbioEnergia IA ⚡

**Consultor energético autónomo para empresas industriales, basado en IA agéntica y datos abiertos.**

La energía más barata es la que ya tienes. Solo hay que saber dónde mirarla.

## Arquitectura

5 agentes de IA orquestados:

| Agente | Función | Fuente de datos |
|--------|---------|-----------------|
| **Geo-Scanner** | Modela cubiertas en 3D vía LiDAR | PNOA (0.5 pts/m²) |
| **Clima** | Evalúa irradiación solar y viento real | AEMET, PVGIS |
| **Simbiosis** | Detecta comunidades energéticas (5 km) | RD-ley 7/2026 |
| **Normativa** | Busca subvenciones aplicables | BOE, BOA, IDAE |
| **Financiero** | Calcula ROI, payback, escenarios | OMIE, mercado |

## Stack

- **Backend:** Python + Flask + SQLAlchemy
- **Frontend:** HTML + CSS (BEM) + JS (Chart.js, Three.js)
- **Datoss:** SQLite (prototipo), APIs abiertas (producción)

## Requisitos

- Python 3.11+
- pip

## Instalación

```bash
# Clonar
git clone <repo-url>
cd SymbioEnergia_IA

# Dependencias
pip install -r requirements.txt

# Ejecutar
python run.py
```

Abrir en el navegador: `http://localhost:5000`

## Licencia

Apache 2.0 — Código abierto desde el primer commit.

---

**TrufaTeam** · Universidad de Zaragoza · EUPT (Teruel)  
Hackathon IA Responsable y Abierta en Industria · Mayo 2026
