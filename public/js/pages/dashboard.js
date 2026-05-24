/* dashboard.js — Mapa 3D Mapbox GL JS Standard style
   Flujo: init → dusk preset → buildings-hit invisible → industrial/empresas →
          búsqueda geocode → click edificio → popup → /estudio */

const DEFAULT_LAT = 41.6488;
const DEFAULT_LON = -0.8913;
const DEFAULT_ZOOM = 16.2;
const PITCH_3D    = 52;
const BEARING_3D  = -18;
const OVERPASS_MIN_ZOOM = 14;
const BUILDING_HEIGHT   = 10;

mapboxgl.accessToken = window.__SYMBIOSIS.mapboxToken;

const map = new mapboxgl.Map({
  container:    'map',
  style:        'mapbox://styles/mapbox/standard',
  center:       [DEFAULT_LON, DEFAULT_LAT],
  zoom:         DEFAULT_ZOOM,
  pitch:        PITCH_3D,
  bearing:      BEARING_3D,
  antialias:    true,
  maxZoom:      21,
  fadeDuration: 150,   // tiles aparecen casi al instante (default: 300ms)
});

map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'bottom-right');
map.addControl(new mapboxgl.ScaleControl({ unit: 'metric' }), 'bottom-left');

const popup = new mapboxgl.Popup({
  maxWidth:    '320px',
  className:   'symbiо-popup',
  closeButton: true,
  closeOnClick: false,
});

const claimedLocations = [];

// ── Carga del mapa ────────────────────────────────────────────────────────────
map.on('load', () => {
  // Standard style v3 — lightPreset 'dusk' da el efecto de maqueta arquitectónica
  // con sombras reales, iluminación direccional y atmósfera crepuscular
  try {
    map.setConfigProperty('basemap', 'lightPreset', 'dusk');
    map.setConfigProperty('basemap', 'showPointOfInterestLabels', false);
    map.setConfigProperty('basemap', 'showTransitLabels', false);
  } catch (_) {}

  // streets-v8 proporciona polígonos de edificios para detección de clics.
  // El Standard style renderiza los edificios internamente con su propia
  // iluminación, así que solo necesitamos una capa invisible encima.
  map.addSource('streets-v8', {
    type: 'vector',
    url:  'mapbox://mapbox.mapbox-streets-v8',
  });

  map.addLayer({
    id:     'buildings-hit',
    type:   'fill-extrusion',
    source: 'streets-v8',
    'source-layer': 'building',
    paint: {
      'fill-extrusion-color':  '#ffffff',
      'fill-extrusion-height': [
        'interpolate', ['linear'], ['zoom'],
        14, 0,
        15, ['coalesce', ['get', 'height'], ['get', 'render_height'], 10],
      ],
      'fill-extrusion-base': [
        'interpolate', ['linear'], ['zoom'],
        14, 0,
        15, ['coalesce', ['get', 'min_height'], 0],
      ],
      'fill-extrusion-opacity': 0.001,
    },
  });

  _addIndustrialLayers();

  // Esperar a que el mapa esté completamente renderizado antes de
  // lanzar llamadas externas (Overpass, KPIs) — el usuario ve el mapa primero
  map.once('idle', () => {
    map.easeTo({ pitch: PITCH_3D, bearing: BEARING_3D, duration: 1800, easing: t => 1 - Math.pow(1 - t, 3) });
    loadDashboardKPIs();
    loadBuildingsInView();
  });
});

map.on('moveend', loadBuildingsInView);
map.on('click', _handleMapClick);

map.on('mouseenter', 'buildings-hit', () => { map.getCanvas().style.cursor = 'crosshair'; });
map.on('mouseleave', 'buildings-hit', () => { map.getCanvas().style.cursor = ''; });

// ── Capa de edificios industriales (Overpass) ─────────────────────────────────
function _addIndustrialLayers() {
  map.addSource('industrial-buildings', {
    type:       'geojson',
    data:       { type: 'FeatureCollection', features: [] },
    generateId: true,
  });

  map.addLayer({
    id:     'industrial-3d',
    type:   'fill-extrusion',
    source: 'industrial-buildings',
    paint: {
      'fill-extrusion-color': [
        'case',
        ['boolean', ['feature-state', 'hover'], false], '#f45d48',
        ['boolean', ['get', 'claimed'], false],          '#f45d48',
        '#0a9090',
      ],
      'fill-extrusion-height':  BUILDING_HEIGHT,
      'fill-extrusion-base':    0,
      'fill-extrusion-opacity': [
        'case',
        ['boolean', ['feature-state', 'hover'], false], 0.95,
        0.82,
      ],
    },
  });

  map.addLayer({
    id:     'industrial-outline',
    type:   'line',
    source: 'industrial-buildings',
    paint: {
      'line-color': [
        'case',
        ['boolean', ['get', 'claimed'], false], '#f45d48',
        '#0a9090',
      ],
      'line-width':   1.5,
      'line-opacity': 0.75,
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
    const props = e.features[0].properties;
    openBuildingPopup(e.lngLat.lat, e.lngLat.lng, props.name, props.claimed);
  });
}

// ── Capa de empresas registradas (círculos coral) ─────────────────────────────
function _addRegisteredLayer() {
  map.addSource('registered-companies', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
  });

  map.addLayer({
    id:     'registered-pulse',
    type:   'circle',
    source: 'registered-companies',
    paint: {
      'circle-radius':       ['interpolate', ['linear'], ['zoom'], 12, 6, 17, 14],
      'circle-color':        '#f45d48',
      'circle-opacity':      0.25,
      'circle-stroke-width': 0,
    },
  });

  map.addLayer({
    id:     'registered-dots',
    type:   'circle',
    source: 'registered-companies',
    paint: {
      'circle-radius':        ['interpolate', ['linear'], ['zoom'], 12, 4, 17, 9],
      'circle-color':         '#f45d48',
      'circle-stroke-width':  2,
      'circle-stroke-color':  '#fff',
      'circle-opacity':       0.9,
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
    const res  = await fetch('/api/companies');
    if (!res.ok) return;
    const data = await res.json();

    claimedLocations.length = 0;
    const features = (data.companies || [])
      .filter(c => c.lat != null && c.lon != null)
      .map(c => {
        claimedLocations.push({ lat: c.lat, lon: c.lon, name: c.name });
        return {
          type:       'Feature',
          geometry:   { type: 'Point', coordinates: [c.lon, c.lat] },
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
    const res  = await fetch('/api/dashboard');
    if (!res.ok) return;
    const data = await res.json();
    document.getElementById('kpi-companies').textContent  = data.total_companies_analyzed;
    document.getElementById('kpi-potencial').textContent  = `${data.total_solar_potential_mwp} MWp`;
    document.getElementById('kpi-co2').textContent        = `${data.co2_emissions_saved_tons_year} t/año`;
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

    const existing        = map.getSource('industrial-buildings')._data;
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
          type:     'Feature',
          geometry: { type: 'Polygon', coordinates: [coords] },
          properties: {
            name:      el.tags?.name || el.tags?.['addr:street'] || 'Edificio',
            claimed:   !!claimed,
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
  // Industrial/registered layers have their own event listeners
  const specific = map.queryRenderedFeatures(e.point, { layers: ['industrial-3d', 'registered-dots'] });
  if (specific.length > 0) return;

  // Only show popup when clicking an actual building (buildings-hit is the dedicated hit-test layer)
  const buildingHit = map.queryRenderedFeatures(e.point, { layers: ['buildings-hit'] });
  if (!buildingHit.length) return;

  const name = buildingHit[0].properties?.name || null;
  openBuildingPopup(e.lngLat.lat, e.lngLat.lng, name, false);
}

// ── Registro AJAX de empresa desde popup ──────────────────────────────────────
async function _claimBuilding(lat, lng) {
  const btn = document.getElementById('btn-claim');
  if (btn) { btn.disabled = true; btn.textContent = 'Registrando...'; }
  const companyName = window.__SYMBIOSIS?.userCompany || 'Mi Empresa';
  try {
    const res = await fetch('/api/companies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: companyName, lat, lon: lng }),
    });
    const data = await res.json();
    if (res.ok) {
      const badge = document.createElement('span');
      badge.className = 'building-popup__badge building-popup__badge--claimed';
      badge.textContent = data.updated ? `Empresa actualizada ✓` : `Empresa registrada ✓`;
      btn?.replaceWith(badge);
      loadRegisteredCompanies();
    } else if (res.status === 409) {
      if (btn) { btn.disabled = false; btn.textContent = `Ya reclamado: ${data.registered_by}`; }
    } else if (res.status === 401) {
      window.location.href = '/login';
    } else {
      if (btn) { btn.disabled = false; btn.textContent = data.error || 'Error al registrar'; }
    }
  } catch {
    if (btn) { btn.disabled = false; btn.textContent = 'Error de red. Reintenta.'; }
  }
}

// ── Popup de edificio ─────────────────────────────────────────────────────────
function openBuildingPopup(lat, lng, name, claimed) {
  const latStr      = lat.toFixed(6);
  const lonStr      = lng.toFixed(6);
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
      const fmt    = n => new Intl.NumberFormat('es-ES').format(n);
      const fmtEur = n => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
      const isClaimed = !!data.registered_by;
      const loggedIn  = window.__SYMBIOSIS?.loggedIn;

      const statusBadge = isClaimed
        ? `<span class="building-popup__badge building-popup__badge--claimed">Reclamado · ${data.registered_by.name}</span>`
        : `<span class="building-popup__badge building-popup__badge--free">Disponible</span>`;

      const claimCta = isClaimed ? ''
        : loggedIn
          ? `<button onclick="_claimBuilding(${lat},${lng})" id="btn-claim" class="building-popup__cta building-popup__cta--claim">Registrar mi empresa aquí →</button>`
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

// ── Búsqueda M3 ───────────────────────────────────────────────────────────────
const searchInput   = document.getElementById('search-input');
const searchBtn     = document.getElementById('search-btn');
const searchClear   = document.getElementById('search-clear');
const searchResults = document.getElementById('search-results');

function _syncClearBtn() {
  searchClear.classList.toggle('hidden', searchInput.value.length === 0);
}

searchInput.addEventListener('input', _syncClearBtn);

searchClear.addEventListener('click', () => {
  searchInput.value = '';
  searchResults.innerHTML = '';
  searchResults.classList.add('hidden');
  searchClear.classList.add('hidden');
  searchInput.focus();
});

async function performSearch() {
  const query = searchInput.value.trim();
  if (!query || query.length < 3) return;

  searchBtn.disabled = true;

  try {
    const res    = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
    if (!res.ok) return;
    const result = await res.json();
    searchResults.innerHTML = '';

    if (result.source === 'error' || result.lat === null) {
      const empty = document.createElement('li');
      empty.className  = 'search-result-item';
      empty.textContent = 'Sin resultados';
      empty.setAttribute('role', 'option');
      searchResults.appendChild(empty);
      searchResults.classList.remove('hidden');
      return;
    }

    const item = document.createElement('li');
    item.className   = 'search-result-item';
    item.textContent = result.formatted_address || query;
    item.setAttribute('role', 'option');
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
  }
}

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') performSearch(); });
document.addEventListener('click', e => { if (!e.target.closest('.search-m3')) searchResults.classList.add('hidden'); });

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
