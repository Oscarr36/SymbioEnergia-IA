# SymbioEnergia IA ⚡

**Consultor energético autónomo para empresas industriales, basado en IA agéntica y datos abiertos.**

> La energía más barata es la que ya tienes. Solo hay que saber dónde mirarla.

[![Licencia Apache 2.0](https://img.shields.io/badge/licencia-Apache%202.0-blue.svg)](LICENSE)
[![Hackathon IA Responsable y Abierta 2026](https://img.shields.io/badge/hackathon-SEDIA%20%7C%20AESIA-green)]()
[![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-yellow)]()

## Stack

- **Backend:** Python 3.11 + Flask 3 + SQLAlchemy
- **Frontend:** HTML + CSS (BEM) + JavaScript (Three.js, Chart.js)
- **Base de datos:** SQLite (desarrollo)

## Instalación

```bash
git clone https://github.com/Oscarr36/SymbioEnergia-IA.git
cd SymbioEnergia-IA

python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # Linux/macOS

pip install -r requirements.txt

cp config/.env.example config/.env
# Edita config/.env con tus claves

python run.py
# → http://localhost:5000
```

## Estructura

```
src/controllers/   — lógica de negocio (5 agentes IA)
src/models/        — esquemas SQLAlchemy
src/views/         — templates Jinja2
src/routes/        — definición de rutas
src/services/      — APIs externas (AEMET, PNOA, OMIE...)
public/            — CSS, JS, assets estáticos
```

## Hoja de ruta

| Fase | Estado | Descripción |
|------|--------|-------------|
| v0.1 — Estructura base | ✅ Completo | Scaffolding Flask MVC, modelos, rutas, templates |
| v0.2 — Frontend 3D | 🔄 En progreso | Viewer 3D (Three.js), mapa Leaflet, búsqueda edificios |
| v0.3 — Agente Clima | ⏳ Pendiente | Integración AEMET OpenData + PVGIS por coordenada exacta |
| v0.4 — Agente Geo | ⏳ Pendiente | Descarga LiDAR PNOA, modelado cubierta 3D, cálculo sombras |
| v0.5 — Agente Simbiosis | ⏳ Pendiente | Detección comunidades energéticas RD-ley 7/2026 (5 km) |
| v0.6 — Agente Normativa | ⏳ Pendiente | Scraper BOE/BOA/IDAE, subvenciones STEP Aragón |
| v0.7 — Agente Financiero | ⏳ Pendiente | Precios OMIE, ROI, payback, escenarios financiación |
| v1.0 — Demo funcional | ⏳ 29 mayo | Demo completa con datos reales Polígono Teruel Norte |

## Código preexistente (Art. 11 T&C)

Este proyecto parte de cero en el repositorio. Algunos prototipos visuales (viewer 3D, mapa) fueron desarrollados por el equipo en las semanas previas al hackathon como exploración técnica. Ese trabajo previo está identificado en el [CONTRIBUTING.md](CONTRIBUTING.md) y **no constituye el núcleo funcional de la solución** — los 5 agentes de IA y la integración con APIs de datos abiertos se desarrollan íntegramente durante el período del hackathon (22-27 mayo 2026).

Todas las dependencias externas son compatibles con Apache 2.0. Ver [CONTRIBUTING.md](CONTRIBUTING.md) para detalle completo.

## Contribuir

Este proyecto está diseñado para ser adaptado por otras comunidades autónomas. Ver [CONTRIBUTING.md](CONTRIBUTING.md).

## Seguridad

Ver [SECURITY.md](SECURITY.md) para reportar vulnerabilidades.

## Equipo

**SymbioTeam** · Universidad de Zaragoza  
Lucía Claver Bolea · Óscar Blasco Armengod  
Hackathon IA Responsable y Abierta en Industria · Mayo 2026

## Licencia

Apache 2.0 — Código abierto desde el primer commit.
