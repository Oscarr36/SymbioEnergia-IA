# SymbioEnergia IA

> **Consultor energético autónomo para empresas industriales** — IA agéntica con datos abiertos, sin caja negra, sin letra pequeña.

[![Licencia Apache 2.0](https://img.shields.io/badge/licencia-Apache%202.0-blue.svg)](LICENSE)
[![Hackathon IA Responsable y Abierta en Industria 2026](https://img.shields.io/badge/hackathon-SEDIA%20%7C%20AESIA%202026-green)](https://www.aesia.es)
[![Python 3.11+](https://img.shields.io/badge/python-3.11%2B-yellow)](https://www.python.org)
[![LangGraph](https://img.shields.io/badge/orquestación-LangGraph-orange)](https://github.com/langchain-ai/langgraph)

---

## El problema

Una empresa industrial que quiere instalar renovables hoy recibe tres presupuestos de tres comerciales distintos, sin ninguna garantía de que alguno sea el adecuado para su instalación concreta. El IDAE lo cuantifica: **más de la mitad de las instalaciones industriales con cubiertas perfectamente aprovechables sigue pagando la tarifa de siempre**. No porque no quieran cambiar. Porque el coste de saber qué cambiar es, hoy, demasiado alto.

## La solución

SymbioEnergia IA es el consultor que no cobra por visita, no tiene comisión de ningún instalador y conoce la legislación de Aragón mejor que cualquier comercial.

La empresa introduce su **ubicación, consumos y última factura**. En minutos recibe un informe con una sola cosa: qué tiene que hacer, cuánto le va a costar, cuándo lo recupera y qué dinero público puede pedir.

La parte que ninguna herramienta del mercado tiene: **SymbioEnergia mira al vecino**. Usando el Real Decreto-ley 7/2026, que permite compartir energía en un radio de cinco kilómetros, el sistema detecta empresas del polígono con perfiles de consumo complementarios y propone alianzas que reducen el coste para todos.

---

## Arquitectura

El núcleo es una **arquitectura de IA agéntica orquestada con LangGraph**. Cinco agentes especializados trabajan en paralelo, coordinados por un orquestador que garantiza coherencia entre sus recomendaciones.

```
                        ┌─────────────────────┐
    Empresa  ──────────▶│    Orquestador       │
    (ubicación,         │    (LangGraph)       │
     consumos,          └──────────┬──────────┘
     factura)                      │
              ┌───────────┬────────┼────────┬───────────┐
              ▼           ▼        ▼        ▼           ▼
        ┌──────────┐ ┌────────┐ ┌──────┐ ┌──────────┐ ┌──────────┐
        │Geo-      │ │Clima   │ │Simb. │ │Normativa │ │Financiero│
        │Scanner   │ │        │ │      │ │          │ │          │
        │(LiDAR    │ │(AEMET  │ │(RD   │ │(BOE/BOA/ │ │(OMIE +   │
        │ PNOA)    │ │PVGIS)  │ │7/26) │ │ IDAE)    │ │ ROI)     │
        └──────────┘ └────────┘ └──────┘ └──────────┘ └──────────┘
              └───────────┴────────┴────────┴───────────┘
                                   │
                                   ▼
                        ┌─────────────────────┐
                        │  Informe unificado  │
                        │  (panel + PDF)      │
                        └─────────────────────┘
```

---

## Agentes

### Geo-Scanner
Descarga los datos **LiDAR del PNOA** (resolución 0,5 m, vuelos 2025) y modela en 3D la cubierta de la nave. Detecta sombras proyectadas por árboles o edificios cercanos y calcula la irradiación solar real, hora a hora, durante todo el año. Sin visita técnica, sin presupuesto previo.

### Clima
Procesa décadas de datos de **AEMET y PVGIS** para la ubicación exacta. Si la nubosidad media es alta, descarta la fotovoltaica. Si el viento es consistente, evalúa minieólica. La recomendación parte de la realidad del lugar, no de un promedio nacional.

### Simbiosis
Aplica el **RD-ley 7/2026** para identificar empresas en un radio de 5 km con perfiles de consumo complementarios. Simula comunidades energéticas locales y calcula el ahorro adicional que se obtiene al compartir infraestructura con los vecinos.

### Normativa
Consulta en tiempo real **BOE, BOA e IDAE** para cruzar el proyecto con las convocatorias abiertas. No genera una lista genérica de ayudas: filtra las que aplican a ese proyecto concreto, con sus requisitos y plazos. Incluye las ayudas **STEP de Aragón** (hasta 500.000 € por proyecto, convocatoria 2026).

### Financiero
Con los datos reales de factura y los precios de mercado de **OMIE**, calcula el ROI, el payback y distintos escenarios de financiación combinando CAPEX propio, deuda y subvenciones. El gerente ve exactamente cuándo empieza a ganar dinero.

---

## Fuentes de datos abiertas

| Fuente | Datos | Agente |
|--------|-------|--------|
| [PNOA LiDAR (IGN)](https://centrodedescargas.cnig.es) | Nube de puntos 0,5 m | Geo-Scanner |
| [AEMET OpenData](https://opendata.aemet.es) | Temperatura, irradiación, viento | Clima |
| [PVGIS (EU-JRC)](https://re.jrc.ec.europa.eu/pvg_tools) | Potencial solar/eólico por coordenada | Clima |
| [BOE](https://boe.es) / [BOA](https://boe.es/legislacion/otras_ccaa/aragon.php) | Convocatorias de subvenciones | Normativa |
| [IDAE](https://www.idae.es) | Guías técnicas y ayudas nacionales | Normativa |
| [OMIE](https://www.omie.es) | Precio horario del mercado eléctrico | Financiero |
| [Catastro (DGC)](https://www.catastro.minhap.es) | Superficie y geometría de parcelas | Geo-Scanner |

---

## Instalación

### Requisitos
- Python 3.11+
- Clave de API para el LLM (ver `.env.example`)

### Pasos

```bash
git clone https://github.com/Oscarr36/SymbioEnergia-IA.git
cd SymbioEnergia-IA

python -m venv .venv
# Windows
.venv\Scripts\activate
# Linux/macOS
source .venv/bin/activate

pip install -r requirements.txt

cp .env.example .env
# Edita .env con tus claves de API
```

### Variables de entorno

```bash
# .env.example
ANTHROPIC_API_KEY=your_key_here
AEMET_API_KEY=your_key_here        # https://opendata.aemet.es/centrodedescargas/altaservicio
LLM_MODEL=claude-sonnet-4-6
```

---

## Uso

### Análisis básico

```python
from symbioenergiaIA import SymbioEnergiaIA

consultor = SymbioEnergiaIA()

informe = consultor.analizar(
    ubicacion="Polígono Industrial Teruel Norte, parcela 42",
    consumo_anual_kwh=185000,
    factura_path="factura_octubre_2025.pdf"  # opcional, mejora la precisión
)

print(informe.resumen())
informe.exportar_pdf("informe_teruel.pdf")
```

### Demo con datos reales

```bash
python examples/demo_teruel.py
```

---

## Estructura del proyecto

```
SymbioEnergia-IA/
├── src/
│   └── symbioenergiaIA/
│       ├── orchestrator.py        # Orquestador LangGraph
│       ├── agents/
│       │   ├── geo_scanner.py     # Análisis LiDAR + sombras
│       │   ├── clima.py           # AEMET + PVGIS
│       │   ├── simbiosis.py       # Comunidades energéticas RD 7/2026
│       │   ├── normativa.py       # BOE/BOA/IDAE en tiempo real
│       │   └── financiero.py      # ROI + payback + subvenciones
│       ├── data/
│       │   └── sources.py         # Conectores a fuentes de datos
│       ├── models/
│       │   └── schemas.py         # Modelos Pydantic
│       └── utils/
│           └── helpers.py
├── tests/
├── examples/
│   └── demo_teruel.py
├── docs/
│   └── architecture.md
├── requirements.txt
├── pyproject.toml
└── LICENSE                        # Apache 2.0
```

---

## IA Responsable

La evaluación **HRIA del PNUD** no es un trámite final: está integrada en el agente de Simbiosis desde el diseño. Antes de proponer una comunidad energética, el sistema verifica que la instalación no genere problemas a terceros (ruido de aerogeneradores sobre zonas residenciales, sombras sobre cubiertas vecinas, barreras digitales). Si detecta un riesgo, lo señala y lo documenta.

Cada recomendación lleva adjunta su **trazabilidad completa**: qué datos se usaron, de qué fuente vienen y con qué margen de confianza se emite la conclusión. Cuando la información no es suficiente para ser concluyente, el sistema lo dice claramente.

**ODS cubiertos:** ODS 7 (energía asequible y no contaminante), ODS 9 (innovación e infraestructura), ODS 13 (acción por el clima).

---

## Equipo — TrufaTeam

| Nombre | Rol | Contacto |
|--------|-----|---------|
| Lucía Claver Bolea | Representante del equipo | claverbolealucia@gmail.com |
| Óscar Blasco Armengod | Desarrollo | blascooscar36@gmail.com |

Universidad de Zaragoza · Hackathon IA Responsable y Abierta en Industria — Mayo 2026

---

## Licencia

Distribuido bajo la **Licencia Apache 2.0**. Ver [LICENSE](LICENSE) para más información.

El módulo de normativa está diseñado para que otras comunidades autónomas puedan adaptarlo a su legislación local. No se utilizan APIs de pago ni modelos propietarios: todo el código es auditable y reproducible.
