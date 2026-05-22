# Arquitectura de SymbioEnergia IA

## Flujo de ejecución

```
Entrada del usuario
  │  ubicación (dirección o coordenadas)
  │  consumo anual (kWh)
  │  factura PDF (opcional)
  ▼
Orquestador (LangGraph StateGraph)
  │
  ├── GeoScanner ──────────────────────────────────────────────────────────────
  │     1. Geocodifica la dirección (Nominatim/OSM)
  │     2. Descarga nube de puntos LiDAR del PNOA (WCS, resolución 0,5 m)
  │     3. Modela la cubierta en 3D con laspy + open3d
  │     4. Detecta sombras proyectadas (edificios, árboles)
  │     5. Calcula irradiación real hora a hora (PVGIS + modelo 3D)
  │     → GeoScannerResult
  │
  ├── Clima ───────────────────────────────────────────────────────────────────
  │     1. Consulta estaciones AEMET más cercanas (API OpenData)
  │     2. Obtiene series históricas de irradiación y viento
  │     3. Cruza con datos PVGIS para la coordenada exacta
  │     4. Decide si fotovoltaica/eólica son viables (no promedios nacionales)
  │     → ClimaResult
  │
  ├── Simbiosis (requiere GeoScanner + Clima) ────────────────────────────────
  │     1. Identifica empresas en radio 5 km (Catastro + datos REE agregados)
  │     2. Clasifica perfiles de consumo (solar, nocturno, continuo, punta)
  │     3. Detecta complementariedades (RD-ley 7/2026)
  │     4. Evalúa riesgos HRIA antes de proponer comunidad
  │     → SimbiosisResult (con riesgos_hria documentados)
  │
  ├── Normativa (requiere ClimaResult) ─────────────────────────────────────
  │     1. Busca convocatorias abiertas en BOE/BOA
  │     2. Filtra ayudas IDAE aplicables al tipo de instalación
  │     3. Cruza con convocatorias STEP de Aragón (hasta 500.000 €)
  │     4. Verifica requisitos y plazos para cada subvención
  │     → NormativaResult
  │
  └── Financiero (requiere todos los anteriores) ───────────────────────────
        1. Descarga precio horario de OMIE (CSV diario)
        2. Calcula ahorro anual con precios reales de la factura
        3. Genera 3 escenarios (sin ayudas / con ayudas / financiación ICO)
        4. Calcula ROI y payback para cada escenario
        → FinancieroResult

Consolidador
  │  Verifica coherencia entre agentes
  │  (si clima descarta FV → financiero no calcula ROI de placas)
  ▼
InformeEnergetico
  │  resumen() → texto legible por el responsable de operaciones
  │  exportar_pdf() → informe con trazabilidad completa
  └── ODS 7 + 9 + 13 calculados automáticamente
```

## Decisiones de diseño

### ¿Por qué LangGraph y no un único LLM?
Un único modelo generalista comete errores al combinar dominios tan distintos como LiDAR, normativa legal y finanzas. Con LangGraph cada agente tiene su propio contexto, sus propias fuentes de datos verificables y puede ser actualizado independientemente sin afectar a los demás.

### ¿Por qué el orquestador invalida recomendaciones?
El método `_consolidar` garantiza que los agentes no se contradigan entre sí. Si el agente Clima descarta la fotovoltaica (nubosidad alta), el Financiero no puede calcular un ROI para placas solares. El sistema nunca entrega al usuario recomendaciones incoherentes.

### ¿Por qué HRIA integrado y no como trámite final?
La evaluación de impacto en derechos humanos se ejecuta en el agente Simbiosis, antes de proponer ninguna comunidad energética. Si detecta un riesgo (ruido, sombras, exclusión digital), lo documenta en el informe pero **no lo oculta para que el informe parezca más limpio**.

## Fuentes de datos y licencias

Ver `src/symbioenergiaIA/data/sources.py` para el catálogo completo de fuentes, licencias y URLs.

## Escalabilidad a otras comunidades autónomas

El módulo `normativa.py` está diseñado para ser adaptable: la lista `_SUBVENCIONES_BASE` puede extenderse con convocatorias de cualquier CCAA sin modificar la arquitectura. La lógica de evaluación de si una subvención aplica al proyecto (`_aplica_al_proyecto`) es independiente de la fuente geográfica.
