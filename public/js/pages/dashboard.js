/* dashboard.js — Mapa 3D Mapbox GL JS
   Flujo: init mapa → terrain + fog + 3D buildings → Overpass industrial →
          empresas registradas → búsqueda geocode → click → /estudio */

const DEFAULT_LAT = 40.364;
const DEFAULT_LON = -1.102;
const DEFAULT_ZOOM = 15.5;
const PITCH_3D = 52;
const BEARING_3D = -18;
const OVERPASS_MIN_ZOOM = 14;
const BUILDING_HEIGHT = 10;

mapboxgl.accessToken = window.__SYMBIOSIS.mapboxToken;

const map = new mapboxgl.Map({
  container: 'map',
  style: 'mapbox://styles/mapbox/dark-v11',
  center: [DEFAULT_LON, DEFAULT_LAT],
  zoom: DEFAULT_ZOOM,
  pitch: PITCH_3D,
  bearing: BEARING_3D,
  antialias: true,
});

map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'bottom-right');
map.addControl(new mapboxgl.ScaleControl({ unit: 'metric' }), 'bottom-left');

// ── Popup reutilizable ────────────────────────────────────────────────────────
const popup = new mapboxgl.Popup({
  maxWidth: '320px',
  className: 'symbiо-popup',
  closeButton: true,
  closeOnClick: false,
});

// ── Registro de empresas para colorear edificios ──────────────────────────────
const claimedLocations = [];

// ── Carga del mapa ────────────────────────────────────────────────────────────
map.on('load', () => {
  _addTerrain();
  _addFog();
  _setWarmLight();
  _addBaseBuildings3D();
  _addIndustrialLayers();
  _addRegisteredLayer();

  loadRegisteredCompanies();
  loadDashboardKPIs();
  loadBuildingsInView();

  // Animación de entrada: desliza cámara suavemente desde planta
  map.once('idle', () => {
    map.easeTo({ pitch: PITCH_3D, bearing: BEARING_3D, duration: 1800, easing: t => 1 - Math.pow(1 - t, 3) });
  });
});

map.on('moveend', loadBuildingsInView);
map.on('click', _handleMapClick);

// ── Terrain ───────────────────────────────────────────────────────────────────
function _addTerrain() {
  map.addSource('mapbox-dem', {
    type: 'raster-dem',
    url: 'mapbox://mapbox.mapbox-terrain-dem-v1',
    tileSize: 512,
    maxzoom: 14,
  });
  map.setTerrain({ source: 'mapbox-dem', exaggeration: 1.2 });
}

// ── Fog — niebla oscura con tinte cálido atardecer ───────────────────────────
function _addFog() {
  map.setFog({
    color: 'rgb(22, 16, 12)',
    'high-color': 'rgb(38, 26, 40)',
    'horizon-blend': 0.05,
    'space-color': 'rgb(8, 5, 18)',
    'star-intensity': 0.38,
  });
}

// ── Luz direccional tipo atardecer desde el suroeste ─────────────────────────
function _setWarmLight() {
  map.setLight({
    anchor: 'map',
    color: 'hsl(36, 72%, 72%)',
    intensity: 0.62,
    position: [1.15, 215, 74],
  });
}

// ── Edificios base 3D — arcilla/chocolate con oclusión ambiental ──────────────
function _addBaseBuildings3D() {
  const labelLayerId = _getFirstLabelLayer();

  map.addLayer({
    id: 'buildings-base-3d',
    source: 'composite',
    'source-layer': 'building',
    filter: ['==', 'extrude', 'true'],
    type: 'fill-extrusion',
    minzoom: 13,
    paint: {
      'fill-extrusion-color': [
        'interpolate', ['linear'], ['zoom'],
        13, '#5c4a43',
        15, '#4e3f38',
        17, '#42342e',
      ],
      'fill-extrusion-height': [
        'interpolate', ['linear'], ['zoom'],
        13, 0,
        13.5, ['get', 'height'],
      ],
      'fill-extrusion-base': [
        'interpolate', ['linear'], ['zoom'],
        13, 0,
        13.5, ['get', 'min_height'],
      ],
      'fill-extrusion-opacity': 0.90,
      'fill-extrusion-ambient-occlusion-intensity': 0.5,
      'fill-extrusion-ambient-occlusion-radius': 3.0,
    },
  }, labelLayerId);
}

function _getFirstLabelLayer() {
  const layers = map.getStyle().layers;
  for (const layer of layers) {
    if (layer.type === 'symbol' && layer.layout?.['text-field']) return layer.id;
  }
  return undefined;
}

// ── Capa de edificios industriales (Overpass) ─────────────────────────────────
function _addIndustrialLayers() {
  map.addSource('industrial-buildings', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    generateId: true,
  });

  // Fill-extrusion 3D
  map.addLayer({
    id: 'industrial-3d',
    type: 'fill-extrusion',
    source: 'industrial-buildings',
    paint: {
      'fill-extrusion-color': [
        'case',
        ['boolean', ['feature-state', 'hover'], false], '#f45d48',
        ['boolean', ['get', 'claimed'], false], '#f45d48',
        '#0a9090',
      ],
      'fill-extrusion-height': BUILDING_HEIGHT,
      'fill-extrusion-base': 0,
      'fill-extrusion-opacity': [
        'case',
        ['boolean', ['feature-state', 'hover'], false], 0.92,
        0.78,
      ],
    },
  });

  // Contorno del edificio
  map.addLayer({
    id: 'industrial-outline',
    type: 'line',
    source: 'industrial-buildings',
    paint: {
      'line-color': [
        'case',
        ['boolean', ['get', 'claimed'], false], '#f45d48',
        '#0a9090',
      ],
      'line-width': 1.5,
      'line-opacity': 0.7,
    },
  });

  let hoveredId = null;

  map.on('mousemove', 'industrial-3d', (e) => {
    map.getCanvas().style.cursor = 'pointer';
    if (e.features.length > 0) {
      if (hoveredId !== null) map.setFeatureState({ source: 'industrial-buildings', id: hoveredId }, { hover: false });
      hoveredId = e.features[0].id;
      map.setFeatureState({ source: 'industrial-buildings', id: hoveredId }, { hover: true });
    }
  });

  map.on('mouseleave', 'industrial-3d', () => {
    map.getCanvas().style.cursor = '';
    if (hoveredId !== null) map.setFeatureState({ source: 'industrial-buildings', id: hoveredId }, { hover: false });
    hoveredId = null;
  });

  map.on('click', 'industrial-3d', (e) => {
    e.preventDefault();
    const feature = e.features[0];
    const props = feature.properties;
    const coords = e.lngLat;
    openBuildingPopup(coords.lat, coords.lng, props.name, props.claimed);
  });
}

// ── Capa de empresas registradas (marcadores coral) ───────────────────────────
function _addRegisteredLayer() {
  map.addSource('registered-companies', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  });

  map.addLayer({
    id: 'registered-pulse',
    type: 'circle',
    source: 'registered-companies',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 6, 17, 14],
      'circle-color': '#f45d48',
      'circle-opacity': 0.25,
      'circle-stroke-width': 0,
    },
  });

  map.addLayer({
    id: 'registered-dots',
    type: 'circle',
    source: 'registered-companies',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 12, 4, 17, 9],
      'circle-color': '#f45d48',
      'circle-stroke-width': 2,
      'circle-stroke-color': '#fff',
      'circle-opacity': 0.9,
    },
  });

  map.on('click', 'registered-dots', (e) => {
    e.preventDefault();
    const props = e.features[0].properties;
    const coords = e.lngLat;
    popup.setLngLat(coords).setHTML(`
      <div class="building-popup">
        <div class="building-popup__header">
          <span class="building-popup__name">${props.name}</span>
        </div>
        <span class="building-popup__badge building-popup__badge--claimed">Red SymbioEnergia</span>
        <div class="building-popup__footer">
          <a href="/estudio?lat=${coords.lat.toFixed(6)}&lon=${coords.lng.toFixed(6)}" class="building-popup__cta">Ver análisis completo →</a>
        </div>
      </div>`).addTo(map);
  });

  map.on('mouseenter', 'registered-dots', () => { map.getCanvas().style.cursor = 'pointer'; });
  map.on('mouseleave', 'registered-dots', () => { map.getCanvas().style.cursor = ''; });
}

// ── Cargar empresas registradas ───────────────────────────────────────────────
async function loadRegisteredCompanies() {
  try {
    const res = await fetch('/api/companies');
    if (!res.ok) return;
    const data = await res.json();
    const companies = data.companies || [];

    claimedLocations.length = 0;
    const features = companies
      .filter(c => c.lat != null && c.lon != null)
      .map(c => {
        claimedLocations.push({ lat: c.lat, lon: c.lon, name: c.name });
        return {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
          properties: { name: c.name, sector: c.sector || '' },
        };
      });

    map.getSource('registered-companies').setData({ type: 'FeatureCollection', features });
  } catch (err) {
    console.error('Error al cargar empresas registradas:', err);
  }
}

// ── Cargar KPIs ───────────────────────────────────────────────────────────────
async function loadDashboardKPIs() {
  try {
    const res = await fetch('/api/dashboard');
    if (!res.ok) return;
    const data = await res.json();
    document.getElementById('kpi-companies').textContent = data.total_companies_analyzed;
    document.getElementById('kpi-potencial').textContent = `${data.total_solar_potential_mwp} MWp`;
    document.getElementById('kpi-co2').textContent = `${data.co2_emissions_saved_tons_year} t/año`;
    const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
    document.getElementById('kpi-step').textContent = fmt.format(data.step_aragon_funds_granted_eur);
  } catch (err) {
    console.error('Error al cargar KPIs:', err);
  }
}

// ── Cargar edificios industriales (Overpass) ──────────────────────────────────
const loadedBBoxes = new Set();

async function loadBuildingsInView() {
  if (map.getZoom() < OVERPASS_MIN_ZOOM) return;

  const bounds = map.getBounds();
  const s = bounds.getSouth().toFixed(3);
  const w = bounds.getWest().toFixed(3);
  const n = bounds.getNorth().toFixed(3);
  const e = bounds.getEast().toFixed(3);
  const bboxKey = `${s},${w},${n},${e}`;
  if (loadedBBoxes.has(bboxKey)) return;
  loadedBBoxes.add(bboxKey);

  try {
    const query = `[out:json][timeout:10];
      (way(${s},${w},${n},${e})["building"];
       relation(${s},${w},${n},${e})["building"];);
      out geom;`;

    const res = await fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`);
    if (!res.ok) return;
    const data = await res.json();

    const existing = map.getSource('industrial-buildings')._data;
    const currentFeatures = existing?.features || [];

    const newFeatures = (data.elements || [])
      .filter(el => el.geometry?.length >= 3)
      .map(el => {
        const coords = el.geometry.map(pt => [pt.lon, pt.lat]);
        if (coords[0][0] !== coords[coords.length - 1][0] || coords[0][1] !== coords[coords.length - 1][1]) {
          coords.push(coords[0]);
        }
        const centLat = coords.reduce((s, c) => s + c[1], 0) / coords.length;
        const centLon = coords.reduce((s, c) => s + c[0], 0) / coords.length;
        const claimed = _nearClaimed(centLat, centLon);
        return {
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [coords] },
          properties: {
            name: el.tags?.name || el.tags?.['addr:street'] || 'Edificio',
            claimed: !!claimed,
            claimedBy: claimed?.name || null,
            centLat, centLon,
          },
        };
      });

    map.getSource('industrial-buildings').setData({
      type: 'FeatureCollection',
      features: [...currentFeatures, ...newFeatures],
    });
  } catch (err) {
    console.error('Error al cargar edificios Overpass:', err);
  }
}

function _nearClaimed(lat, lon) {
  const THRESH = 0.0005;
  return claimedLocations.find(c => Math.abs(c.lat - lat) < THRESH && Math.abs(c.lon - lon) < THRESH) || null;
}

// ── Click genérico en el mapa ─────────────────────────────────────────────────
function _handleMapClick(e) {
  const layers = ['industrial-3d', 'registered-dots'];
  const hit = map.queryRenderedFeatures(e.point, { layers });
  if (hit.length > 0) return; // manejado por los listeners de cada capa
  openBuildingPopup(e.lngLat.lat, e.lngLat.lng, null, false);
}

// ── Popup de edificio ─────────────────────────────────────────────────────────
function openBuildingPopup(lat, lng, name, claimed) {
  const latStr = lat.toFixed(6);
  const lonStr = lng.toFixed(6);
  const displayName = name || 'Edificio';

  popup.setLngLat([lng, lat]).setHTML(`
    <div class="building-popup">
      <div class="building-popup__header">
        <span class="building-popup__name">${displayName}</span>
        <span class="building-popup__area">Analizando...</span>
      </div>
      <div class="building-popup__loading">
        <div class="building-popup__spinner"></div>
        <span class="building-popup__loading-text">Calculando potencial solar...</span>
      </div>
    </div>`).addTo(map);

  fetch(`/api/building-summary?lat=${latStr}&lon=${lonStr}`)
    .then(r => r.json())
    .then(data => {
      if (data.error) throw new Error(data.error);
      const fmt = n => new Intl.NumberFormat('es-ES').format(n);
      const fmtEur = n => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
      const isClaimed = !!data.registered_by;
      const loggedIn = window.__SYMBIOSIS?.loggedIn;

      const statusBadge = isClaimed
        ? `<span class="building-popup__badge building-popup__badge--claimed">Reclamado · ${data.registered_by.name}</span>`
        : `<span class="building-popup__badge building-popup__badge--free">Disponible</span>`;

      const claimCta = isClaimed ? ''
        : loggedIn
          ? `<a href="/mi-empresa" class="building-popup__cta building-popup__cta--claim">Registrar mi empresa aquí →</a>`
          : `<a href="/registro" class="building-popup__cta building-popup__cta--claim">¿Tu empresa aquí? Regístrate →</a>`;

      popup.setHTML(`
        <div class="building-popup">
          <div class="building-popup__header">
            <span class="building-popup__name">${data.building_name}</span>
            <span class="building-popup__area">${fmt(Math.round(data.total_area_m2))} m²</span>
          </div>
          ${statusBadge}
          <div class="building-popup__metrics">
            <div class="building-popup__metric">
              <span class="building-popup__metric-label">Potencial solar</span>
              <span class="building-popup__metric-value">${fmt(data.solar_kwh_year)} kWh/año</span>
            </div>
            <div class="building-popup__metric">
              <span class="building-popup__metric-label">Paneles estimados</span>
              <span class="building-popup__metric-value">${fmt(data.panel_count)} uds.</span>
            </div>
            <div class="building-popup__metric">
              <span class="building-popup__metric-label">Ahorro CO₂/año</span>
              <span class="building-popup__metric-value">${data.co2_savings_t} t CO₂</span>
            </div>
            <div class="building-popup__metric">
              <span class="building-popup__metric-label">Subvención máx.</span>
              <span class="building-popup__metric-value">${fmtEur(data.subsidy_max_eur)}</span>
            </div>
          </div>
          <div class="building-popup__footer">
            <a href="/estudio?lat=${latStr}&lon=${lonStr}" class="building-popup__cta">Ver análisis completo →</a>
            ${claimCta}
          </div>
        </div>`);
    })
    .catch(() => {
      popup.setHTML(`
        <div class="building-popup">
          <div class="building-popup__error">
            No se pudo cargar el análisis.
            <a href="/estudio?lat=${latStr}&lon=${lonStr}">Ir a estudio →</a>
          </div>
        </div>`);
    });
}

// ── Búsqueda ──────────────────────────────────────────────────────────────────
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchResults = document.getElementById('search-results');

async function performSearch() {
  const query = searchInput.value.trim();
  if (!query || query.length < 3) return;

  searchBtn.disabled = true;
  searchBtn.textContent = '...';

  try {
    const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
    if (!res.ok) return;
    const result = await res.json();
    searchResults.innerHTML = '';

    if (result.source === 'error' || result.lat === null) {
      searchResults.innerHTML = '<div class="search-result-item">Sin resultados</div>';
      searchResults.classList.remove('hidden');
      return;
    }

    const item = document.createElement('div');
    item.className = 'search-result-item';
    item.textContent = result.formatted_address || query;
    item.addEventListener('click', () => {
      map.flyTo({ center: [result.lon, result.lat], zoom: 17, pitch: PITCH_3D, bearing: BEARING_3D, duration: 1600 });
      searchResults.classList.add('hidden');
    });
    searchResults.appendChild(item);
    searchResults.classList.remove('hidden');
  } catch (err) {
    console.error('Error de geocodificación:', err);
  } finally {
    searchBtn.disabled = false;
    searchBtn.textContent = 'Buscar';
  }
}

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', e => { if (e.key === 'Enter') performSearch(); });
document.addEventListener('click', e => { if (!e.target.closest('.search-box')) searchResults.classList.add('hidden'); });

// ── Demo Teruel Norte ─────────────────────────────────────────────────────────
document.getElementById('btn-demo-teruel').addEventListener('click', () => {
  map.flyTo({ center: [DEFAULT_LON, DEFAULT_LAT], zoom: DEFAULT_ZOOM, pitch: PITCH_3D, bearing: BEARING_3D, duration: 1800 });
});

// ── Toggle 3D / 2D ────────────────────────────────────────────────────────────
document.getElementById('btn-3d').addEventListener('click', function () {
  this.classList.add('map-controls__btn--active');
  document.getElementById('btn-2d').classList.remove('map-controls__btn--active');
  map.easeTo({ pitch: PITCH_3D, bearing: BEARING_3D, duration: 800 });
});

document.getElementById('btn-2d').addEventListener('click', function () {
  this.classList.add('map-controls__btn--active');
  document.getElementById('btn-3d').classList.remove('map-controls__btn--active');
  map.easeTo({ pitch: 0, bearing: 0, duration: 800 });
});
