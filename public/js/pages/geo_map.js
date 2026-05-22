/* geo_map.js — Leaflet map + Overpass building selection + solar analysis */

var map = null;
var selectedLayer = null;
var buildingLayers = [];
var selectedBuilding = null;
var activeLat = 40.345;
var activeLon = -1.107;
var loadTimer = null;
var isAnalyzing = false;
var currentChart = null;

/* ── Init ── */

document.addEventListener('DOMContentLoaded', function () {
  initMap();
  bindSearch();
  bindAnalyze();
  showEmptyState();
});

function initMap() {
  map = L.map('mapContainer', {
    center: [activeLat, activeLon],
    zoom: 16,
    zoomControl: false
  });

  L.control.zoom({ position: 'topleft' }).addTo(map);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19
  }).addTo(map);

  map.on('moveend', debounceLoad);
  loadBuildings();
}

function debounceLoad() {
  clearTimeout(loadTimer);
  loadTimer = setTimeout(loadBuildings, 700);
}

/* ── Overpass API ── */

function loadBuildings() {
  if (!map) return;

  var zoom = map.getZoom();
  var hint = document.getElementById('mapHint');

  if (zoom < 14) {
    if (hint) hint.textContent = 'Acerca el mapa para ver los edificios';
    return;
  }

  if (hint) hint.textContent = 'Cargando edificios...';

  var b = map.getBounds();
  var query = '[out:json][timeout:25];(way["building"](' +
    b.getSouth().toFixed(6) + ',' + b.getWest().toFixed(6) + ',' +
    b.getNorth().toFixed(6) + ',' + b.getEast().toFixed(6) +
    '););out body;>;out skel qt;';

  fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(query)
  })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      renderBuildings(data);
      if (hint) hint.textContent = 'Haz clic en un edificio para seleccionarlo';
    })
    .catch(function () {
      if (hint) hint.textContent = 'Error cargando edificios';
    });
}

function renderBuildings(data) {
  buildingLayers.forEach(function (l) {
    if (l !== selectedLayer) map.removeLayer(l);
  });
  buildingLayers = [];

  var nodes = {};
  data.elements.forEach(function (el) {
    if (el.type === 'node') nodes[el.id] = [el.lat, el.lon];
  });

  data.elements.forEach(function (el) {
    if (el.type !== 'way' || !el.nodes || el.nodes.length < 3) return;
    var coords = el.nodes.map(function (id) { return nodes[id]; }).filter(Boolean);
    if (coords.length < 3) return;

    var poly = L.polygon(coords, styleDefault());
    poly.osmData = { id: el.id, tags: el.tags || {}, coords: coords };

    poly.on('click', function (e) { L.DomEvent.stopPropagation(e); selectBuilding(poly); });
    poly.on('mouseover', function () { if (poly !== selectedLayer) poly.setStyle(styleHover()); });
    poly.on('mouseout', function () { if (poly !== selectedLayer) poly.setStyle(styleDefault()); });
    poly.addTo(map);
    buildingLayers.push(poly);
  });
}

function styleDefault() {
  return { color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.18, weight: 1.5 };
}
function styleHover() {
  return { color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.38, weight: 2 };
}
function styleSelected() {
  return { color: '#ef4444', fillColor: '#ef4444', fillOpacity: 0.45, weight: 2.5 };
}

/* ── Building selection ── */

function selectBuilding(poly) {
  if (selectedLayer) selectedLayer.setStyle(styleDefault());
  selectedLayer = poly;
  poly.setStyle(styleSelected());
  poly.bringToFront();

  var center = poly.getBounds().getCenter();
  activeLat = center.lat;
  activeLon = center.lng;

  var area = calcAreaM2(poly.osmData.coords);
  var tags = poly.osmData.tags;

  selectedBuilding = {
    id: poly.osmData.id,
    lat: center.lat,
    lon: center.lng,
    area: Math.round(area),
    name: tags.name || tags['addr:street'] || 'Edificio ' + poly.osmData.id,
    type: tags.building || 'yes',
    levels: parseInt(tags['building:levels'] || '1', 10) || 1
  };

  showBuildingInfo(selectedBuilding);
}

function calcAreaM2(coords) {
  var R = 6371000;
  var n = coords.length;
  var area = 0;
  for (var i = 0; i < n; i++) {
    var j = (i + 1) % n;
    var lat1 = coords[i][0] * Math.PI / 180;
    var lng1 = coords[i][1] * Math.PI / 180;
    var lat2 = coords[j][0] * Math.PI / 180;
    var lng2 = coords[j][1] * Math.PI / 180;
    area += (lng2 - lng1) * (2 + Math.sin(lat1) + Math.sin(lat2));
  }
  return Math.abs(area * R * R / 2);
}

/* ── Sidebar ── */

var TYPE_LABELS = {
  industrial: 'Industrial', warehouse: 'Almacén', commercial: 'Comercial',
  office: 'Oficinas', retail: 'Comercio', yes: 'Edificio', house: 'Vivienda',
  apartments: 'Apartamentos', school: 'Colegio', church: 'Iglesia',
  hospital: 'Hospital', hotel: 'Hotel', garage: 'Garaje', farm: 'Agrícola'
};

function showEmptyState() {
  var el = document.getElementById('buildingSelectInfo');
  if (!el) return;
  el.innerHTML =
    '<div class="geo-empty-state">' +
    '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" style="color:var(--color-text-muted);opacity:.4">' +
    '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4"/><path d="M8 6h8"/><path d="M8 10h8"/><path d="M8 14h4"/></svg>' +
    '<p>Selecciona un edificio<br>en el mapa</p>' +
    '</div>';
  var btn = document.getElementById('btnAnalyze');
  if (btn) btn.style.display = 'none';
  var res = document.getElementById('geoResults');
  if (res) res.style.display = 'none';
}

function showBuildingInfo(b) {
  var el = document.getElementById('buildingSelectInfo');
  var btn = document.getElementById('btnAnalyze');
  var res = document.getElementById('geoResults');
  if (!el) return;

  var typeLabel = TYPE_LABELS[b.type] || b.type;

  el.innerHTML =
    '<div class="geo-building-card">' +
    '<div class="geo-building-card__header">' +
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4"/></svg>' +
    '<span>' + escHtml(b.name) + '</span>' +
    '</div>' +
    '<div class="panel-popup__row"><span class="panel-popup__label">Tipo</span><span class="panel-popup__data">' + typeLabel + '</span></div>' +
    '<div class="panel-popup__row"><span class="panel-popup__label">Sup. aprox.</span><span class="panel-popup__data">' + b.area.toLocaleString('es-ES') + ' m²</span></div>' +
    '<div class="panel-popup__row"><span class="panel-popup__label">Plantas</span><span class="panel-popup__data">' + b.levels + '</span></div>' +
    '<div class="panel-popup__row" style="border:none"><span class="panel-popup__label">Coordenadas</span><span class="panel-popup__data" style="font-size:.6875rem">' + b.lat.toFixed(5) + '°N, ' + Math.abs(b.lon).toFixed(5) + '°O</span></div>' +
    '</div>';

  if (btn) btn.style.display = 'flex';
  if (res) res.style.display = 'none';
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ── Analysis ── */

function bindAnalyze() {
  var btn = document.getElementById('btnAnalyze');
  if (!btn) return;
  btn.addEventListener('click', function () {
    if (!selectedBuilding || isAnalyzing) return;
    analyzeBuilding(selectedBuilding);
  });
}

function analyzeBuilding(b) {
  isAnalyzing = true;
  var btn = document.getElementById('btnAnalyze');
  var ld = document.getElementById('geoLoading');

  if (btn) {
    btn.disabled = true;
    btn.innerHTML =
      '<div style="width:12px;height:12px;border:2px solid rgba(255,255,255,.3);border-top-color:#fff;border-radius:50%;animation:geoSpin .7s linear infinite;flex-shrink:0"></div>' +
      'Analizando...';
  }
  if (ld) ld.style.display = 'flex';

  var roofArea = Math.max(50, Math.min(b.area || 800, 8000));

  fetch('/api/geo?lat=' + b.lat + '&lon=' + b.lon + '&roofArea=' + roofArea)
    .then(function (r) { return r.json(); })
    .then(function (d) {
      isAnalyzing = false;
      if (ld) ld.style.display = 'none';
      if (btn) { btn.disabled = false; btn.innerHTML = btnAnalyzeIcon() + 'Nueva análisis'; }
      showAnalysisResults(d, b);
    })
    .catch(function () {
      isAnalyzing = false;
      if (ld) ld.style.display = 'none';
      if (btn) { btn.disabled = false; btn.innerHTML = btnAnalyzeIcon() + 'Analizar edificio'; }
    });
}

function btnAnalyzeIcon() {
  return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>';
}

function showAnalysisResults(d, b) {
  var s = d.shadowAnalysis;
  var res = document.getElementById('geoResults');
  if (!res) return;
  res.style.display = 'block';

  var locName = document.getElementById('geoLocationName');
  var locCoords = document.getElementById('geoLocationCoords');
  var optArea = document.getElementById('geoOptimalArea');
  var sunHours = document.getElementById('geoSunHours');
  var shadowPct = document.getElementById('geoShadowPct');
  var peakPower = document.getElementById('geoPeakPower');

  if (locName) locName.textContent = s.locationName || b.name;
  if (locCoords) locCoords.textContent = b.lat.toFixed(4) + '°N, ' + Math.abs(b.lon).toFixed(4) + '°O';
  if (optArea) optArea.textContent = Math.round(s.optimalPanelArea).toLocaleString('es-ES') + ' m²';
  if (sunHours) sunHours.textContent = s.sunHoursPerDay + ' h';
  if (shadowPct) shadowPct.textContent = s.shadedPercentage + ' %';
  if (peakPower) peakPower.textContent = Math.round(s.optimalPanelArea * 0.15) + ' kWp';

  if (s.monthlyIrradiance && typeof createChart === 'function') {
    if (currentChart) { currentChart.destroy(); currentChart = null; }
    currentChart = createChart(
      'chartGeoIrradiance', 'bar',
      s.monthlyIrradiance.map(function (x) { return x.month; }),
      [{ label: 'kWh/m²', data: s.monthlyIrradiance.map(function (x) { return x.kwhPerM2; }), backgroundColor: '#10b981', borderRadius: 4 }],
      { plugins: { legend: { display: false } }, color: '#94a3b8', scales: { x: { grid: { color: 'rgba(148,163,184,0.06)' } }, y: { grid: { color: 'rgba(148,163,184,0.06)' } } } }
    );
  }

  res.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ── Search ── */

function bindSearch() {
  var btn = document.getElementById('btnGeoAnalyze');
  var addr = document.getElementById('geoAddress');
  if (!btn || !addr) return;

  btn.addEventListener('click', function () { searchAddress(addr.value.trim()); });
  addr.addEventListener('keydown', function (e) { if (e.key === 'Enter') searchAddress(addr.value.trim()); });
  document.addEventListener('click', function (e) {
    var r = document.getElementById('geoSearchResults');
    if (r && !e.target.closest('.geo-location-bar')) r.style.display = 'none';
  });
}

function searchAddress(q) {
  if (!q || q.length < 2) return;

  var m = q.match(/^(-?\d+\.?\d*)\s*[,;]\s*(-?\d+\.?\d*)$/);
  if (m) {
    var lat = parseFloat(m[1]), lon = parseFloat(m[2]);
    if (!isNaN(lat) && !isNaN(lon)) { flyTo(lat, lon); return; }
  }

  var rd = document.getElementById('geoSearchResults');
  rd.innerHTML = '<div class="geo-location-bar__searching">Buscando...</div>';
  rd.style.display = 'block';

  fetch('https://nominatim.openstreetmap.org/search?q=' + encodeURIComponent(q) +
    '&format=json&limit=6&countrycodes=es')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      rd.innerHTML = '';
      if (!data.length) {
        rd.innerHTML = '<div class="geo-location-bar__noresult">Sin resultados</div>';
        return;
      }
      data.forEach(function (item) {
        var d = document.createElement('div');
        d.className = 'geo-location-bar__result';
        var parts = item.display_name.split(',');
        d.textContent = parts.slice(0, 4).join(',');
        d.addEventListener('click', function () {
          document.getElementById('geoAddress').value = parts.slice(0, 3).join(',');
          rd.style.display = 'none';
          flyTo(parseFloat(item.lat), parseFloat(item.lon));
        });
        rd.appendChild(d);
      });
    })
    .catch(function () {
      rd.innerHTML = '<div class="geo-location-bar__noresult">Error de conexión</div>';
    });
}

function flyTo(lat, lon) {
  activeLat = lat;
  activeLon = lon;
  if (map) map.flyTo([lat, lon], 16, { duration: 1.2 });
}
