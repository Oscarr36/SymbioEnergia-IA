var map = null;
var selectedLayer = null;
var buildingLayers = [];
var loadTimer = null;
var selectedBuilding = null;

document.addEventListener('DOMContentLoaded', function () {
  initMap();
  bindSearch();
});

function initMap() {
  map = L.map('mapContainer', {
    center: [40.345, -1.107],
    zoom: 6,
    zoomControl: false
  });

  L.control.zoom({ position: 'topleft' }).addTo(map);

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>',
    subdomains: 'abcd',
    maxZoom: 20
  }).addTo(map);

  map.on('moveend', debounceLoad);
  map.on('click', function () {
    if (selectedLayer) {
      selectedLayer.setStyle(styleDefault());
      selectedLayer = null;
    }
  });
}

function debounceLoad() {
  clearTimeout(loadTimer);
  loadTimer = setTimeout(loadBuildings, 700);
}

function styleDefault() {
  return { color: '#10b981', fillColor: '#10b981', fillOpacity: 0.12, weight: 1.5 };
}
function styleHover() {
  return { color: '#10b981', fillColor: '#10b981', fillOpacity: 0.3, weight: 2 };
}
function styleSelected() {
  return { color: '#f59e0b', fillColor: '#f59e0b', fillOpacity: 0.45, weight: 2.5 };
}

function loadBuildings() {
  if (!map) return;
  var zoom = map.getZoom();
  var hint = document.getElementById('mapHint');
  var loading = document.getElementById('mapLoading');

  if (zoom < 15) {
    if (hint) hint.textContent = 'Acerca el mapa para ver los edificios (zoom 15+)';
    buildingLayers.forEach(function (l) { map.removeLayer(l); });
    buildingLayers = [];
    return;
  }

  if (hint) hint.textContent = 'Cargando edificios…';
  if (loading) loading.style.display = 'flex';

  var b = map.getBounds();
  var padding = 0.005;
  var query = '[out:json][timeout:25];(' +
    'way["building"](' +
    (b.getSouth() - padding) + ',' + (b.getWest() - padding) + ',' +
    (b.getNorth() + padding) + ',' + (b.getEast() + padding) +
    ');' +
    'relation["building"](' +
    (b.getSouth() - padding) + ',' + (b.getWest() - padding) + ',' +
    (b.getNorth() + padding) + ',' + (b.getEast() + padding) +
    ');' +
    ');out body;>;out skel qt;';

  fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(query)
  })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (loading) loading.style.display = 'none';
      renderBuildings(data);
      if (hint) {
        var count = buildingLayers.length;
        hint.innerHTML = count + ' edificios encontrados <span style="opacity:0.5">— Haz clic en uno para analizarlo</span>';
      }
    })
    .catch(function () {
      if (loading) loading.style.display = 'none';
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
    if (el.type !== 'way' || !el.nodes || el.nodes.length < 4) return;
    var coords = el.nodes.map(function (id) { return nodes[id]; }).filter(Boolean);
    if (coords.length < 4) return;

    var area = calcArea(coords);
    if (area < 50) return;

    var poly = L.polygon(coords, styleDefault());
    poly.osmData = {
      id: el.id,
      tags: el.tags || {},
      coords: coords,
      area: Math.round(area),
      center: getCenter(coords),
      levels: parseInt(el.tags['building:levels'] || '1', 10) || 1,
      name: el.tags.name || el.tags['addr:street'] || el.tags['addr:city'] || 'Edificio',
      type: el.tags.building || 'yes',
      height: parseFloat(el.tags.height) || 0,
    };

    poly.on('click', function (e) {
      L.DomEvent.stopPropagation(e);
      selectBuilding(poly);
    });
    poly.on('mouseover', function () {
      if (poly !== selectedLayer) poly.setStyle(styleHover());
    });
    poly.on('mouseout', function () {
      if (poly !== selectedLayer) poly.setStyle(styleDefault());
    });
    poly.addTo(map);
    buildingLayers.push(poly);
  });
}

function calcArea(coords) {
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

function getCenter(coords) {
  var lat = 0, lon = 0;
  for (var i = 0; i < coords.length; i++) {
    lat += coords[i][0];
    lon += coords[i][1];
  }
  return { lat: lat / coords.length, lon: lon / coords.length };
}

function selectBuilding(poly) {
  if (selectedLayer) {
    selectedLayer.setStyle(styleDefault());
  }
  selectedLayer = poly;
  poly.setStyle(styleSelected());
  poly.bringToFront();

  var osm = poly.osmData;
  var center = osm.center;

  selectedBuilding = {
    id: osm.id,
    lat: center.lat,
    lon: center.lon,
    area: osm.area,
    name: osm.name,
    type: osm.type,
    levels: osm.levels,
    height: osm.height,
    footprint: osm.coords,
  };

  var typeLabel = TYPE_LABELS[osm.type] || osm.type;
  var hint = document.getElementById('mapHint');
  if (hint) {
    hint.innerHTML =
      '<strong>' + escHtml(osm.name) + '</strong>' +
      '<span style="opacity:0.6;margin-left:8px">' + typeLabel + '</span>' +
      '<span style="opacity:0.4;margin-left:8px">' + osm.area.toLocaleString('es-ES') + ' m²</span>' +
      '<button id="btnAnalyzeBuilding" style="margin-left:12px;padding:4px 14px;background:#10b981;color:#0a0e17;border:none;border-radius:4px;font-weight:600;font-size:0.75rem;cursor:pointer">Analizar</button>';
    var btn = document.getElementById('btnAnalyzeBuilding');
    if (btn) {
      btn.addEventListener('click', function () {
        goToStudy(osm);
      });
    }
  }
}

var TYPE_LABELS = {
  industrial: 'Industrial', warehouse: 'Almac&eacute;n', commercial: 'Comercial',
  office: 'Oficinas', retail: 'Comercio', yes: 'Edificio', house: 'Vivienda',
  apartments: 'Apartamentos', school: 'Colegio', church: 'Iglesia',
  hospital: 'Hospital', hotel: 'Hotel', garage: 'Garaje', farm: 'Agr&iacute;cola',
  civic: 'P&uacute;blico', government: 'Gobierno', university: 'Universidad',
  factory: 'F&aacute;brica'
};

function goToStudy(osm) {
  var center = osm.center || getCenter(osm.coords);
  sessionStorage.setItem('buildingFootprint', JSON.stringify(osm.coords));
  sessionStorage.setItem('buildingCenter', JSON.stringify(center));
  sessionStorage.setItem('buildingArea', osm.area);
  sessionStorage.setItem('buildingLevels', osm.levels);
  sessionStorage.setItem('buildingName', osm.name);
  sessionStorage.setItem('buildingType', osm.type);
  sessionStorage.setItem('buildingHeight', osm.height);
  var consumption = Math.round(osm.area * 180);
  window.location.href = '/estudio?lat=' + center.lat + '&lon=' + center.lon + '&name=' + encodeURIComponent(osm.name) + '&area=' + osm.area + '&levels=' + osm.levels + '&consumption=' + consumption;
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function bindSearch() {
  var btn = document.getElementById('btnSearch');
  var input = document.getElementById('searchAddress');
  var results = document.getElementById('searchResults');

  function searchAddress(q) {
    if (!q || q.length < 2) return;
    results.innerHTML = '<div class="spain-map__search-status">Buscando…</div>';
    results.style.display = 'block';

    fetch('https://nominatim.openstreetmap.org/search?q=' + encodeURIComponent(q) +
      '&format=json&limit=6&countrycodes=es')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        results.innerHTML = '';
        if (!data.length) {
          results.innerHTML = '<div class="spain-map__search-status">Sin resultados</div>';
          return;
        }
        data.forEach(function (item) {
          var d = document.createElement('div');
          d.className = 'spain-map__search-item';
          var parts = item.display_name.split(',');
          var displayType = item.type === 'industrial' ? 'Pol&iacute;gono Industrial' :
            item.type === 'city' ? 'Ciudad' :
            item.type === 'town' ? 'Municipio' : 'Direcci&oacute;n';
          d.innerHTML = '<span class="spain-map__search-type">' + displayType + '</span><span>' + parts.slice(0, 4).join(', ') + '</span>';
          d.addEventListener('click', function () {
            input.value = parts.slice(0, 3).join(', ');
            results.style.display = 'none';
            if (map) {
              map.flyTo([parseFloat(item.lat), parseFloat(item.lon)], 17, { duration: 1.2 });
              setTimeout(loadBuildings, 1500);
            }
          });
          results.appendChild(d);
        });
      })
      .catch(function () {
        results.innerHTML = '<div class="spain-map__search-status">Error de conexi&oacute;n</div>';
      });
  }

  if (btn) {
    btn.addEventListener('click', function () { searchAddress(input.value.trim()); });
  }
  if (input) {
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') searchAddress(input.value.trim());
    });
  }

  document.addEventListener('click', function (e) {
    if (results && !e.target.closest('.spain-map__search')) {
      results.style.display = 'none';
    }
  });
}
