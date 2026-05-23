# SymbioEnergia IA ⚡

**Consultor energético autónomo para empresas industriales — IA agéntica, datos abiertos, privacidad garantizada.**

> La energía más barata es la que ya tienes. Solo hay que saber dónde mirarla.

[![Licencia Apache 2.0](https://img.shields.io/badge/licencia-Apache%202.0-blue.svg)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-yellow.svg)]()
[![Hackathon IA Responsable 2026](https://img.shields.io/badge/hackathon-SEDIA%20%7C%20AESIA%20%7C%20Aragón-green.svg)]()
[![ODS 7](https://img.shields.io/badge/ODS-7%20%7C%209%20%7C%2013-brightgreen.svg)]()

---

## ¿Qué es SymbioEnergia IA?

SymbioEnergia IA democratiza el acceso al asesoramiento energético industrial. Una pyme que no puede permitirse una auditoría de 15.000 € ahora puede obtener en segundos:

- **Análisis del tejado** por coordenada exacta, con datos LiDAR del PNOA (IGN) y nube de puntos 3D
- **Radiación solar real** a partir de datos ERA5 de Open-Meteo (3 años de histórico)
- **Comunidades energéticas** con empresas vecinas en radio de 5 km, conforme al RD-ley 7/2026
- **Subvenciones aplicables** — STEP Aragón (hasta 500.000 €), MOVES III, ICO, Horizon Europe, LIFE, FEDER/PREAR, REPowerEU
- **ROI, payback y VAN** calculados con precios OMIE reales y escenarios de financiación bancaria
- **Informe ejecutivo** generado por LLM (LLaMA 3.3-70b), con anonimización PII antes de cada consulta (AI Act compliant)

Todo con **fuentes 100% abiertas y gratuitas**, sin APIs de pago como núcleo, y con trazabilidad completa de cada dato.

---

## Demo rápida

```
python run.py
# Abrir http://localhost:5000
# Buscar empresa en el mapa → clic en edificio → Ver análisis completo
```

El flujo completo:

```
Mapa Leaflet → búsqueda Nominatim → footprint OSM
    ↓
Viewer 3D (Three.js) + nube de puntos LiDAR
    ↓
5 agentes en paralelo:
  Geo-Scanner  →  LiDAR PNOA procedimental + Overpass
  Clima        →  Open-Meteo ERA5 (datos reales)
  Simbiosis    →  Empresas vecinas OSM + BD registradas (RD 7/2026)
  Normativa    →  Subvenciones BOA/IDAE + 5 proyectos europeos
  Financiero   →  ROI / payback / VAN / TIR + escenario bancario
    ↓
Informe IA → Ollama local → GROQ LLaMA-3.3-70b → fallback estructurado
```

---

## Instalación

### Requisitos

- Python 3.11+
- Git

### Instalación básica (sin claves de API — todo funciona con fallback)

```bash
git clone https://github.com/Oscarr36/SymbioEnergia-IA.git
cd SymbioEnergia-IA

python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # Linux/macOS

pip install -r requirements.txt

cp config/.env.example config/.env
# Solo es obligatorio FLASK_SECRET_KEY para empezar

python run.py
# → http://localhost:5000
```

### Variables de entorno opcionales

| Variable | Para qué sirve | Fallback si no está |
|----------|---------------|---------------------|
| `FLASK_SECRET_KEY` | Firma sesiones Flask | **Obligatoria** |
| `GROQ_API_KEY` | LLM cloud LLaMA-3.3-70b | Informe estructurado local |
| `AEMET_API_KEY` | Datos clima AEMET | Open-Meteo ERA5 (gratuito) |
| `GOOGLE_GEOCODING_API_KEY` | Geocodificación mejorada | Nominatim OSM |
| `OLLAMA_MODEL` | Modelo Ollama local | `llama3.2` por defecto |

### IA local con Ollama (datos nunca salen del servidor)

```bash
# Instalar Ollama: https://ollama.ai
ollama pull llama3.2
# Con Ollama corriendo en localhost:11434, SymbioEnergia lo detecta automáticamente
```

---

## Arquitectura

```
SymbioEnergia-IA/
├── src/
│   ├── controllers/        # Lógica de negocio — un controlador por agente
│   │   ├── geo_controller.py
│   │   ├── climate_controller.py
│   │   ├── symbiosis_controller.py
│   │   ├── regulatory_controller.py
│   │   ├── financial_controller.py
│   │   ├── llm_controller.py
│   │   ├── company_controller.py
│   │   └── auth_controller.py
│   ├── services/           # Integraciones con APIs externas
│   │   ├── lidar_service.py        # PNOA LiDAR (IGN) + Overpass
│   │   ├── climate_service.py      # Open-Meteo ERA5
│   │   ├── symbiosis_service.py    # Matching vecinos RD 7/2026
│   │   ├── regulatory_service.py   # BOA/IDAE + proyectos europeos
│   │   ├── financial_service.py    # OMIE + ROI
│   │   ├── llm_service.py          # Ollama → GROQ → fallback
│   │   └── anonymizer_service.py   # Presidio + regex fallback
│   ├── models/             # SQLAlchemy ORM
│   │   ├── company_model.py
│   │   └── user_model.py
│   ├── routes/             # Blueprints Flask
│   │   ├── web_routes.py   # HTML (/, /estudio, /login, /mi-empresa...)
│   │   └── api_routes.py   # JSON (/api/geo, /api/climate...)
│   └── views/              # Templates Jinja2
│       └── pages/
├── public/                 # Estáticos (CSS, JS, assets)
│   ├── css/
│   └── js/
│       ├── components/scene3d.js   # Three.js viewer 3D
│       └── pages/estudio.js        # 5 agentes en paralelo
├── config/
│   ├── app_config.py
│   └── .env.example
└── run.py
```

**Patrón:** MVC con servicios desacoplados. Las rutas no tienen lógica. Los controladores orquestan los servicios. Los servicios no se llaman entre sí.

---

## Fuentes de datos abiertas

| Dato | Fuente | Licencia |
|------|--------|---------|
| Geometría de edificios | OpenStreetMap / Overpass API | ODbL |
| Nube de puntos LiDAR | PNOA IGN (procedimental) | CC BY 4.0 |
| Radiación solar y clima | Open-Meteo ERA5 (ECMWF) | CC BY 4.0 |
| Subvenciones nacionales | BOE / IDAE | Datos abiertos |
| Subvenciones Aragón | BOA (Boletín Oficial Aragón) | Datos abiertos |
| Proyectos europeos | Horizon Europe / CORDIS / LIFE | Datos abiertos |
| Geocodificación | Nominatim (OSM) | ODbL |
| Límites provinciales | OpenStreetMap GeoJSON | ODbL |

**Ninguna fuente requiere pago.** Todas tienen fallback si no están disponibles.

---

## Seguridad y privacidad (AI Act compliant)

### Anonimización PII antes de cada consulta LLM

Antes de enviar cualquier texto al modelo de lenguaje, `anonymizer_service.py` detecta y sustituye entidades sensibles:

- **Capa 1:** Microsoft Presidio (NLP, reconocimiento de entidades)
- **Capa 2:** Regex para CIF, NIF, IBAN, email, teléfono (fallback sin dependencias pesadas)

El informe de anonimización (`entities_found`, `method`) se incluye en la respuesta de la API para trazabilidad.

### IA local con Ollama

Con Ollama activo en `localhost:11434`, **los datos nunca salen del servidor**. La cadena de proveedores es:

```
Ollama local  →  GROQ cloud  →  fallback estructurado (sin LLM)
```

### Gestión de secretos

Las claves API se cargan solo desde `config/.env` (excluido del repositorio). Ver `config/.env.example` para la plantilla.

---

## API REST

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/geo?lat=X&lon=Y` | Análisis LiDAR y geometría de cubierta |
| GET | `/api/climate?lat=X&lon=Y` | Radiación ERA5 y microclima |
| GET | `/api/symbiosis?lat=X&lon=Y` | Comunidades energéticas vecinas |
| GET | `/api/regulatory?lat=X&lon=Y` | Subvenciones aplicables |
| GET | `/api/financial?lat=X&lon=Y` | ROI, payback, VAN, TIR |
| POST | `/api/llm/analysis` | Informe ejecutivo IA |
| GET | `/api/llm/health` | Estado proveedores LLM (Ollama / GROQ) |
| POST | `/api/companies` | Registrar empresa en la red |
| GET | `/api/companies?lat=X&lon=Y&radius_km=5` | Empresas registradas en radio |
| POST | `/api/user/company` | Sincronizar análisis con perfil usuario |

---

## Adaptar a otra comunidad autónoma

SymbioEnergia está diseñado para ser reutilizable. Para adaptarlo a tu CCAA:

**1. Subvenciones locales** — edita `src/services/regulatory_service.py`:

```python
SUBSIDIES_DB = [
    {
        "nombre": "Tu programa regional",
        "organismo": "Tu consejería de energía",
        "ccaa": ["Tu CCAA"],
        "porcentaje_max": 40,
        "importe_max": 300000,
        ...
    }
]
```

**2. Datos climáticos adicionales** — `src/services/climate_service.py` usa Open-Meteo ERA5, que cubre toda Europa. No requiere cambios.

**3. Límites geográficos** — sustituye el GeoJSON en `data/geo/spain-provinces.geojson` por el de tu región.

**4. Variables de entorno** — actualiza `config/.env` con las claves de tu boletín oficial regional si tiene API.

---

## HRIA — Evaluación de Impacto en Derechos Humanos

El agente Simbiosis integra una evaluación HRIA antes de proponer comunidades energéticas:

- Verifica que no haya impactos negativos en zonas residenciales vecinas (ruido, sombras)
- Evalúa barreras digitales para los participantes de la comunidad
- Genera un `hria_score` (0-100) y lista de riesgos con acciones correctoras

Toda recomendación incluye: fuente de dato + margen de confianza + fecha de consulta.

---

## Alineamiento ODS

| ODS | Cómo lo cubre |
|-----|--------------|
| **ODS 7** — Energía asequible y no contaminante | Democratiza asesoramiento energético solar sin coste para la pyme |
| **ODS 9** — Industria, innovación e infraestructura | Herramienta de código abierto reutilizable por cualquier CCAA |
| **ODS 13** — Acción por el clima | Cuantifica reducción de CO₂ y apoya comunidades energéticas locales |

---

## Versiones

| Versión | Descripción |
|---------|-------------|
| v0.1.0 | Estructura base, scaffolding Flask MVC |
| v0.2.0 | 5 agentes operativos, login empresas, Ollama + Presidio, proyectos europeos |

---

## Equipo

**SymbioTeam** · Universidad de Zaragoza

| Persona | Rol |
|---------|-----|
| Óscar Blasco Armengod | Backend, IA, arquitectura |
| Lucía Claver Bolea | Frontend, UX, normativa |

Hackathon IA Responsable y Abierta en Industria · SEDIA · AESIA · EDIH Aragón · ITA · Mayo 2026

---

## Contribuir

¿Quieres adaptar esto a tu región o mejorar algún agente? Ver [CONTRIBUTING.md](CONTRIBUTING.md).

Para reportar vulnerabilidades de seguridad: [SECURITY.md](SECURITY.md).

---

## Licencia

Apache 2.0 — ver [LICENSE](LICENSE).

Código 100% abierto desde el primer commit. Dependencias compatibles con Apache 2.0.
