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

## Equipo

**TrufaTeam** · Universidad de Zaragoza  
Lucía Claver Bolea · Óscar Blasco Armengod  
Hackathon IA Responsable y Abierta en Industria · Mayo 2026

## Licencia

Apache 2.0 — Código abierto desde el primer commit.
