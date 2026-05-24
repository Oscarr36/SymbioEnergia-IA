# SymbioEnergia IA

**Consultor energético autónomo para empresas industriales — IA agéntica, datos abiertos, privacidad garantizada.**

> La energía más barata es la que ya tienes. Solo hay que saber dónde mirarla.

[![Licencia Apache 2.0](https://img.shields.io/badge/licencia-Apache%202.0-blue.svg)](LICENSE)
[![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-yellow.svg)]()
[![Hackathon IA Responsable 2026](https://img.shields.io/badge/hackathon-SEDIA%20%7C%20AESIA%20%7C%20Aragón-green.svg)]()
[![ODS 7](https://img.shields.io/badge/ODS-7%20%7C%209%20%7C%2013-brightgreen.svg)]()

---

## ¿Qué es SymbioEnergia IA?

Una pyme que no puede permitirse una auditoría energética de 15.000 € puede obtener en segundos, gratis y sin visita técnica:

- **Análisis del tejado** por coordenada exacta, con datos LiDAR del PNOA (IGN) y viewer 3D interactivo
- **Radiación solar real** a partir de datos ERA5 de Open-Meteo (3 años de histórico por punto)
- **Comunidades energéticas** con empresas vecinas en radio de 5 km, conforme al RD-ley 7/2026
- **Subvenciones aplicables** — STEP Aragón (hasta 500.000 €), MOVES III, ICO, Horizon Europe, LIFE, FEDER/PREAR, REPowerEU
- **ROI, payback y VAN** calculados con precios OMIE reales y escenarios de financiación bancaria
- **Informe ejecutivo IA** generado por LLaMA 3.3-70b, con anonimización PII antes de cada consulta (AI Act compliant)

Todo con **fuentes 100% abiertas y gratuitas**. Sin APIs de pago como núcleo. Con trazabilidad completa de cada dato.

---

## Demo rápida

```
python run.py
# Abrir http://localhost:5000
# Buscar empresa en el mapa → clic en edificio → análisis completo en 5 agentes
```

Flujo completo:

```
Mapa 3D (Mapbox GL JS) → búsqueda M3 Search Bar → footprint OSM
    ↓
Viewer 3D (Three.js) + nube de puntos LiDAR procedimental
    ↓
5 agentes en paralelo (Promise.all, AbortController 18s):
  Geo-Scanner  →  LiDAR PNOA + Overpass API
  Clima        →  Open-Meteo ERA5 (datos reales, 3 años)
  Simbiosis    →  Empresas vecinas OSM + BD registradas (RD-ley 7/2026, radio 5 km)
  Normativa    →  Subvenciones BOA/IDAE + 5 programas europeos
  Financiero   →  ROI / payback / VAN / TIR + escenario bancario OMIE
    ↓
Análisis guardado en BD MySQL (10 tablas con FK)
    ↓
Informe IA → Ollama local → GROQ LLaMA-3.3-70b → fallback estructurado
```

---

## Instalación

### Requisitos

- Python 3.11+
- MySQL 8.x (XAMPP recomendado en Windows, MySQL nativo en Linux/macOS)
- Git

### Paso a paso

```bash
git clone https://github.com/Oscarr36/SymbioEnergia-IA.git
cd SymbioEnergia-IA

python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # Linux/macOS

pip install -r requirements.txt

cp config/.env.example config/.env
# Editar config/.env — al menos FLASK_SECRET_KEY y MAPBOX_TOKEN son obligatorios
```

Inicializar la base de datos (crea las tablas, inserta usuario demo):

```bash
# Asegúrate de que MySQL está corriendo (XAMPP → Start MySQL)
python scripts/db_init.py
```

Arrancar:

```bash
python run.py
# → http://localhost:5000
```

### Variables de entorno

| Variable | Para qué sirve | Fallback si no está |
|----------|---------------|---------------------|
| `FLASK_SECRET_KEY` | Firma sesiones Flask | **Obligatoria** |
| `MAPBOX_TOKEN` | Mapa 3D con edificios extruidos | **Obligatoria** (token gratuito en mapbox.com) |
| `MYSQL_HOST` | Host BD | `localhost` |
| `MYSQL_PORT` | Puerto BD | `3306` |
| `MYSQL_USER` | Usuario BD | `root` |
| `MYSQL_PASSWORD` | Contraseña BD | `` (vacía en XAMPP por defecto) |
| `MYSQL_DB` | Nombre base de datos | `symbioenergia` |
| `GROQ_API_KEY` | LLM cloud LLaMA-3.3-70b | Fallback estructurado local |
| `AEMET_API_KEY` | Datos clima AEMET oficial | Open-Meteo ERA5 (gratuito, sin clave) |
| `GOOGLE_GEOCODING_API_KEY` | Geocodificación mejorada | Nominatim OSM (gratuito) |
| `OLLAMA_MODEL` | Modelo Ollama local | `llama3.2` |

### IA local con Ollama (datos nunca salen del servidor)

```bash
# Instalar Ollama: https://ollama.ai
ollama pull llama3.2
# SymbioEnergia detecta Ollama en localhost:11434 automáticamente
# Si no hay Ollama → usa GROQ → si no → fallback estructurado local
```

El informe de anonimización viaja con cada respuesta de la API para trazabilidad completa.

---

## Arquitectura

```
SymbioEnergia-IA/
├── src/
│   ├── controllers/          # Lógica de negocio — un controlador por agente
│   │   ├── geo_controller.py
│   │   ├── climate_controller.py
│   │   ├── symbiosis_controller.py
│   │   ├── regulatory_controller.py
│   │   ├── financial_controller.py
│   │   ├── llm_controller.py           # ask_llm(), ask_analysis() — rate limited
│   │   ├── company_controller.py       # 1 empresa por usuario, dedup 50m
│   │   ├── auth_controller.py          # login, registro, verificación email
│   │   ├── building_summary_controller.py
│   │   └── analysis_save_controller.py # guarda los 5 agentes en transacción
│   ├── services/             # Integraciones con APIs externas
│   │   ├── lidar_service.py        # PNOA LiDAR (IGN) + Overpass footprints
│   │   ├── climate_service.py      # Open-Meteo ERA5 + fallback AEMET
│   │   ├── symbiosis_service.py    # Matching vecinos RD-ley 7/2026
│   │   ├── regulatory_service.py   # BOA/IDAE + 5 programas europeos
│   │   ├── financial_service.py    # OMIE + ROI/payback/VAN/TIR
│   │   ├── llm_service.py          # Cadena: Ollama → GROQ → fallback
│   │   ├── anonymizer_service.py   # Presidio + regex fallback (AI Act)
│   │   ├── email_service.py        # Verificación email SMTP
│   │   └── rate_limiter.py         # In-memory, thread-safe
│   ├── models/               # SQLAlchemy ORM — 10 tablas MySQL
│   │   ├── user_model.py
│   │   ├── company_model.py
│   │   ├── analysis_model.py       # BuildingAnalysis
│   │   ├── agent_results_model.py  # GeoResult, ClimateResult, FinancialResult,
│   │   │                           # SymbiosisResult, SymbiosisNeighbor
│   │   ├── invoice_model.py        # InvoiceUpload — facturas PDF
│   │   └── llm_report_model.py     # LlmReport — informes IA guardados
│   ├── routes/
│   │   ├── web_routes.py    # HTML: /, /mapa, /estudio, /login, /mi-empresa...
│   │   └── api_routes.py    # JSON: /api/geo, /api/climate, /api/llm...
│   └── views/               # Templates Jinja2
├── public/                  # CSS + JS estáticos
│   ├── css/base/variables.css      # Todos los tokens de diseño
│   └── js/
│       ├── components/scene3d.js   # Three.js viewer 3D (SymbioScene)
│       └── pages/
│           ├── dashboard.js        # Mapbox GL JS 3D + Overpass + M3 search
│           └── estudio.js          # 5 agentes en paralelo + guardar en BD
├── database/
│   ├── schema.sql           # Schema MySQL con FK y cascades
│   └── current.sql          # Volcado actual de la BD
├── scripts/
│   ├── db_init.py           # Crea BD, aplica schema, siembra usuario demo
│   └── db_export.py         # Vuelca MySQL → database/current.sql
└── config/
    ├── app_config.py
    └── .env.example
```

**Patrón:** MVC con servicios desacoplados. Las rutas no contienen lógica. Los controladores orquestan los servicios. Los servicios no se llaman entre sí.

---

## API REST

### Agentes de análisis

| Método | Ruta | Parámetros | Descripción |
|--------|------|-----------|-------------|
| GET | `/api/geo` | `lat`, `lon` | Análisis LiDAR y geometría de cubierta |
| GET | `/api/climate` | `lat`, `lon` | Radiación ERA5 y microclima |
| GET | `/api/symbiosis` | `lat`, `lon` | Comunidades energéticas vecinas (RD-ley 7/2026) |
| GET | `/api/regulatory` | `lat`, `lon` | Subvenciones aplicables |
| GET | `/api/financial` | `lat`, `lon`, `kwh` | ROI, payback, VAN, TIR |
| GET | `/api/building-summary` | `lat`, `lon` | Resumen rápido del edificio (rate: 30/min) |

### IA

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/llm/analysis` | Informe ejecutivo IA (rate: 20/h por IP) |
| GET | `/api/llm/health` | Estado proveedores: Ollama / GROQ / fallback |

### Empresas y análisis

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/companies` | Registrar empresa en la red Simbiosis |
| GET | `/api/companies` | Empresas registradas en radio (`lat`, `lon`, `radius_km`) |
| POST | `/api/analysis/save` | Guardar análisis completo en BD (5 agentes + LLM) |
| GET | `/api/user/analyses` | Historial de análisis del usuario autenticado |
| POST | `/api/user/company` | Sincronizar datos de análisis con perfil usuario |

---

## Fuentes de datos abiertas

| Dato | Fuente | Licencia |
|------|--------|---------|
| Geometría de edificios | OpenStreetMap / Overpass API | ODbL |
| Nube de puntos LiDAR | PNOA IGN | CC BY 4.0 |
| Radiación solar y clima | Open-Meteo ERA5 (ECMWF) | CC BY 4.0 |
| Subvenciones nacionales | BOE / IDAE | Datos abiertos |
| Subvenciones Aragón | BOA (Boletín Oficial Aragón) | Datos abiertos |
| Proyectos europeos | Horizon Europe / CORDIS / LIFE | Datos abiertos |
| Precios eléctricos | OMIE (mercado ibérico) | Datos abiertos |
| Geocodificación | Nominatim (OSM) | ODbL |
| Mapa base 3D | Mapbox GL JS (token gratuito) | Mapbox ToS |

Ninguna fuente de datos requiere pago. Todas tienen fallback si no están disponibles.

---

## Seguridad y privacidad

### Anonimización PII antes de cada consulta LLM

`anonymizer_service.py` detecta y anonimiza entidades sensibles antes de que cualquier texto llegue al modelo:

- **Capa 1:** Microsoft Presidio (NLP — nombres, organizaciones, localizaciones)
- **Capa 2:** Regex para CIF, NIF, IBAN, email, teléfono (fallback sin dependencias pesadas)

Cada respuesta incluye `entities_found` y `method` para trazabilidad completa.

### IA local con Ollama

Con Ollama activo en `localhost:11434`, los datos nunca salen del servidor. Cadena de proveedores:

```
Ollama local (privado)  →  GROQ cloud (LLaMA-3.3-70b)  →  fallback estructurado local
```

### Rate limiting

Límites por IP, en memoria, sin dependencias externas:

| Endpoint | Límite |
|----------|--------|
| LLM (`/api/llm/*`) | 20 req / hora |
| Building summary | 30 req / minuto |
| Registro de usuario | 5 req / hora |
| Reenvío email verificación | 3 req / hora |
| Registro de empresa | 5 req / hora |

### Security headers

Cada respuesta incluye: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `X-XSS-Protection`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`.

### Gestión de secretos

Las claves API se cargan exclusivamente desde `config/.env` (excluido del repositorio vía `.gitignore`). Ver `config/.env.example` para la plantilla.

---

## HRIA — Evaluación de Impacto en Derechos Humanos

El agente Simbiosis integra una evaluación HRIA **antes** de proponer comunidades energéticas:

- Verifica ausencia de impactos negativos en zonas residenciales vecinas (ruido, sombras de aerogeneradores)
- Evalúa barreras digitales para los participantes de la comunidad
- Genera un `hria_score` (0–100) y lista de riesgos con acciones correctoras
- Si los datos son insuficientes, el sistema lo declara explícitamente — nunca lo oculta

Toda recomendación incluye: fuente de dato + margen de confianza + fecha de consulta.

---

## Alineamiento ODS

| ODS | Cómo lo cubre |
|-----|--------------|
| **ODS 7** — Energía asequible y no contaminante | Democratiza asesoramiento energético solar sin coste para la pyme |
| **ODS 9** — Industria, innovación e infraestructura | Herramienta de código abierto reutilizable por cualquier CCAA |
| **ODS 13** — Acción por el clima | Cuantifica reducción de CO₂ y facilita comunidades energéticas locales |

---

## Adaptar a otra comunidad autónoma

**1. Subvenciones locales** — editar `src/services/regulatory_service.py`:

```python
SUBSIDIES_DB = [
    {
        "nombre": "Tu programa regional",
        "organismo": "Tu consejería de energía",
        "ccaa": ["Tu CCAA"],
        "porcentaje_max": 40,
        "importe_max": 300_000,
        ...
    }
]
```

**2. Datos climáticos** — `climate_service.py` usa Open-Meteo ERA5, que cubre toda Europa. No requiere cambios.

**3. BD de referencia** — el schema en `database/schema.sql` es agnóstico a la región. Solo cambiar las subvenciones.

---

## Versiones

| Versión | Descripción |
|---------|-------------|
| v0.1.0 | Estructura base, scaffolding Flask MVC |
| v0.2.0 | 5 agentes operativos, login empresas, Ollama + Presidio, proyectos europeos, Mapbox 3D |
| v0.3.0 | BD MySQL real (10 tablas), rate limiting global, security headers, email verificación, historial análisis, mapa cristal Apple, campus UNIZAR como vista inicial |

---

## Equipo

**SymbioTeam** · Universidad de Zaragoza

| Persona | Rol |
|---------|-----|
| Óscar Blasco Armengod | Backend, IA, arquitectura, BD |
| Lucía Claver Bolea | Frontend, UX, diseño, normativa |

Hackathon IA Responsable y Abierta en Industria · SEDIA · AESIA · EDIH Aragón · ITA · Mayo 2026

---

## Licencia

Apache 2.0 — ver [LICENSE](LICENSE).

Código 100% abierto desde el primer commit. Todas las dependencias son compatibles con Apache 2.0.
