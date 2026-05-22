# Cómo colaborar en SymbioEnergia IA

Somos dos: **Óscar** y **Lucía**. Este documento define exactamente cómo trabajamos para que el código siempre sea coherente, aunque cada uno esté trabajando en su parte.

---

## El contrato de trabajo

### Regla número 1 — el `.readmeAI` es la fuente de verdad
Antes de escribir una sola línea, abre una sesión de IA y dale el `.readmeAI`. El asistente leerá exactamente qué estructura existe, qué convenciones seguir y en qué estado está el proyecto. Así los dos generamos código con la misma semántica.

### Regla número 2 — nunca commits directos a `main`
Cada uno trabaja en su rama. Main solo recibe código revisado.

### Regla número 3 — el `.readmeAI` se actualiza al final de cada sesión
Si creas un fichero nuevo, cambias una función o tomas una decisión de diseño → actualiza el `.readmeAI`. Así la otra persona (y su IA) lo verá en la siguiente sesión.

---

## Flujo de trabajo

```
1. git pull origin main          ← siempre empezar con lo último
2. git checkout -b feature/mi-modulo
3. [ trabajar — ver módulos abajo ]
4. git add .
5. git commit -m "feat(scope): descripcion"
6. git push origin feature/mi-modulo
7. Abrir Pull Request en GitHub → pedir review al otro
8. Merge a main
```

---

## Quién trabaja en qué

| Módulo | Ficheros principales | Responsable |
|--------|---------------------|------------|
| Backend — servicios IA | `src/services/*.py` | — |
| Backend — controladores | `src/controllers/*.py` | — |
| Frontend — 3D viewer | `public/js/components/scene3d.js` | — |
| Frontend — dashboard (mapa) | `public/js/pages/dashboard.js` | — |
| Frontend — página estudio | `public/js/pages/estudio.js` | — |
| CSS — estilos globales | `public/css/base/`, `public/css/components/` | — |
| CSS — páginas | `public/css/pages/` | — |
| Templates HTML | `src/views/pages/` | — |

> Rellena la columna "Responsable" con tu nombre cuando empieces a trabajar en ese módulo.

---

## Convenciones de commits

```
feat(scope):    nueva funcionalidad
fix(scope):     corrección de bug
chore(scope):   mantenimiento (deps, config, .readmeAI)
style(scope):   solo CSS/formato, sin lógica
refactor(scope): refactorización sin cambio de comportamiento
test(scope):    añadir o corregir tests
docs(scope):    documentación
```

**Scopes:** `geo` · `climate` · `symbiosis` · `regulatory` · `financial` · `dashboard` · `estudio` · `ui` · `api` · `db`

Ejemplos:
```
feat(climate): integrar AEMET OpenData con coordenadas reales
fix(estudio): corregir paneles solares fuera del footprint
chore(readmeai): actualizar PROGRESS con tareas completadas
```

---

## Resolución de conflictos

Si los dos modificáis el mismo fichero:

1. `git pull origin main` — actualizar tu rama con lo último de main
2. Resolver los conflictos manualmente
3. Commitear la resolución: `git commit -m "chore: merge conflict resolution"`

Para **evitar conflictos**: antes de empezar a trabajar en un fichero, comenta en el grupo que vas a tocarlo. Respeta los módulos asignados en la tabla de arriba.

---

## Requisitos del hackathon que afectan al código

> Estos requisitos son **obligatorios**. El incumplimiento descalifica el proyecto.

| Requisito | Detalle |
|----------|---------|
| **Licencia Apache 2.0** | Todo el código bajo Apache 2.0 desde el primer commit. No mezclar con librerías incompatibles (GPL, propietarias). |
| **Código 100% abierto** | Sin APIs de pago como componente central. Sin modelos propietarios como caja negra sin explicabilidad. |
| **IA como núcleo** | La IA debe ser el componente central, no un añadido cosmético. |
| **Demo real** | El vídeo del 29 de mayo debe mostrar la app funcionando de verdad, no mockups ni screencasts de diseño. |
| **HRIA integrado** | El agente Simbiosis debe evaluar impactos negativos antes de recomendar comunidades energéticas. |
| **Trazabilidad** | Cada recomendación debe indicar qué datos se usaron, de qué fuente y con qué margen de confianza. |
| **Código preexistente** | Si usáis código de proyectos anteriores, debe estar documentado y no puede ser el núcleo no modificado de la solución. |

### Deadlines
| Fecha | Qué hay que tener listo |
|-------|------------------------|
| **27 mayo** | Repo público + README documentado |
| **29 mayo** | Vídeo demo (app real) + evaluación HRIA en hria.eu |
| **2 junio** | Presentación presencial Zaragoza — 10 min demo + Q&A |

---

## Setup en una máquina nueva

```bash
git clone https://github.com/Oscarr36/SymbioEnergia-IA.git
cd SymbioEnergia-IA

python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # Linux/macOS

pip install -r requirements.txt

cp config/.env.example config/.env
# Edita config/.env — añade FLASK_SECRET_KEY y AEMET_API_KEY

python run.py
# → http://localhost:5000
```

---

## Usar la IA de forma efectiva

Al iniciar cualquier sesión de IA (Claude, Cursor, etc.):

1. **Dale el `.readmeAI`** — es el contexto completo del proyecto
2. La IA sabrá exactamente qué estructura existe, qué convenciones seguir y en qué estado está todo
3. Al terminar la sesión, pídele que **actualice el `.readmeAI`** con los cambios que hizo

Ejemplo de prompt de inicio:
```
Aquí está el .readmeAI de mi proyecto. Léelo completamente antes de empezar.
[pegar contenido del .readmeAI]
```

---

## Contacto

| Persona | Email | GitHub |
|---------|-------|--------|
| Óscar Blasco Armengod | blascooscar36@gmail.com | @Oscarr36 |
| Lucía Claver Bolea | claverbolealucia@gmail.com | — |
