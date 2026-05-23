// dashboard.js — Controlador del mapa Leaflet interactivo
// Flujo: inicializar mapa OSM/CartoDB → cargar KPIs → cargar edificios Overpass → búsqueda /api/geocode → click → /estudio

document.addEventListener('DOMContentLoaded', () => {
  // 1. Inicializar Mapa (Centrado por defecto en Polígono Industrial Teruel Norte)
  const defaultLat = 40.364;
  const defaultLon = -1.102;
  const map = L.map('map', {
    zoomControl: false // Lo posicionaremos en otro sitio o lo ocultamos para estética premium
  }).setView([defaultLat, defaultLon], 16);

  // Posicionar control de zoom en la esquina inferior derecha
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  // Capa de mapa claro (CartoDB Positron)
  L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 20
  }).addTo(map);

  // Capa de límites provinciales desde GeoJSON
  let provinceLayer = L.layerGroup().addTo(map);
  fetch('/api/provinces-geojson')
    .then(r => r.json())
    .then(data => {
      L.geoJSON(data, {
        style: { color: '#078080', weight: 1.2, fillOpacity: 0.04 },
      }).addTo(provinceLayer);
    })
    .catch(() => {});

  // Marcador especial brillante en el centro inicial
  const marker = L.circleMarker([defaultLat, defaultLon], {
    color: '#078080',
    fillColor: '#f45d48',
    fillOpacity: 0.85,
    radius: 8,
    weight: 3,
    className: 'pulsing-marker'
  }).addTo(map).bindPopup('<b>Polígono Industrial Teruel Norte</b><br>Centro del área demo.').openPopup();

  // Registro de edificios reclamados para colorear polígonos
  const claimedBuildings = [];

  // Capa de empresas registradas en la red SymbioEnergia
  const registeredLayer = L.layerGroup().addTo(map);

  async function loadRegisteredCompanies() {
    try {
      const response = await fetch('/api/companies');
      if (!response.ok) return;
      const data = await response.json();
      const companies = data.companies || [];
      registeredLayer.clearLayers();
      claimedBuildings.length = 0;
      companies.forEach(company => {
        if (company.lat == null || company.lon == null) return;
        claimedBuildings.push({ lat: company.lat, lon: company.lon, name: company.name });
        const sectorText = company.sector ? `<br><span style="color:var(--color-text-muted)">Sector: ${company.sector}</span>` : '';
        L.circleMarker([company.lat, company.lon], {
          color: '#f45d48',
          fillColor: '#f45d48',
          fillOpacity: 0.85,
          radius: 10,
          weight: 2.5,
        })
          .addTo(registeredLayer)
          .bindPopup(
            `<div class="building-popup">
              <div class="building-popup__header">
                <span class="building-popup__name">${company.name}</span>
              </div>
              <p style="margin:4px 0;font-size:0.85rem">
                Red SymbioEnergia${sectorText}
              </p>
            </div>`
          );
      });
    } catch (error) {
      console.error('Error al cargar empresas registradas:', error);
    }
  }
  loadRegisteredCompanies();

  // 2. Cargar KPIs del Dashboard
  async function loadDashboardKPIs() {
    try {
      const response = await fetch('/api/dashboard');
      if (response.ok) {
        const data = await response.json();
        document.getElementById('kpi-companies').textContent = data.total_companies_analyzed;
        document.getElementById('kpi-potencial').textContent = `${data.total_solar_potential_mwp} MWp`;
        document.getElementById('kpi-co2').textContent = `${data.co2_emissions_saved_tons_year} t/año`;
        
        // Formatear dinero
        const eurFormatter = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
        document.getElementById('kpi-step').textContent = eurFormatter.format(data.step_aragon_funds_granted_eur);
      }
    } catch (error) {
      console.error('Error al cargar KPIs del dashboard:', error);
    }
  }
  loadDashboardKPIs();

  // Comprueba si un punto está cerca de algún edificio reclamado (radio ~50 m)
  function nearClaimed(lat, lon) {
    const THRESH = 0.0005;
    return claimedBuildings.find(c => Math.abs(c.lat - lat) < THRESH && Math.abs(c.lon - lon) < THRESH) || null;
  }

  // Helpers para popup de edificios
  function polygonCentroid(latlngs) {
    const n = latlngs.length;
    let lat = 0, lng = 0;
    latlngs.forEach(pt => { lat += pt[0]; lng += pt[1]; });
    return [lat / n, lng / n];
  }

  function openBuildingPopup(centroid, tags) {
    const lat = centroid[0].toFixed(6);
    const lon = centroid[1].toFixed(6);
    const name = (tags && (tags.name || tags['addr:street'])) || 'Edificio';

    const loadingHTML = `
      <div class="building-popup">
        <div class="building-popup__header">
          <span class="building-popup__name">${name}</span>
          <span class="building-popup__area">Analizando...</span>
        </div>
        <div class="building-popup__loading">
          <div class="building-popup__spinner"></div>
          <span class="building-popup__loading-text">Calculando potencial solar...</span>
        </div>
      </div>`;

    const popup = L.popup({ maxWidth: 300 })
      .setLatLng(centroid)
      .setContent(loadingHTML)
      .openOn(map);

    fetch(`/api/building-summary?lat=${lat}&lon=${lon}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        const fmt = n => new Intl.NumberFormat('es-ES').format(n);
        const fmtEur = n => new Intl.NumberFormat('es-ES', {
          style: 'currency', currency: 'EUR', maximumFractionDigits: 0
        }).format(n);

        const isClaimed = !!data.registered_by;
        const statusBadge = isClaimed
          ? `<span class="building-popup__badge building-popup__badge--claimed">Reclamado · ${data.registered_by.name}</span>`
          : `<span class="building-popup__badge building-popup__badge--free">Disponible</span>`;

        const loggedIn = window.__SYMBIOSIS?.loggedIn;
        const claimCta = isClaimed
          ? ''
          : loggedIn
            ? `<a href="/mi-empresa" class="building-popup__cta building-popup__cta--claim">Registrar mi empresa aquí →</a>`
            : `<a href="/registro" class="building-popup__cta building-popup__cta--claim">¿Tu empresa aquí? Regístrate →</a>`;

        popup.setContent(`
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
              <a href="/estudio?lat=${lat}&lon=${lon}" class="building-popup__cta">
                Ver análisis completo →
              </a>
              ${claimCta}
            </div>
          </div>`);
      })
      .catch(() => {
        popup.setContent(`
          <div class="building-popup">
            <div class="building-popup__error">
              Error al cargar análisis.
              <a href="/estudio?lat=${lat}&lon=${lon}">Ir a estudio →</a>
            </div>
          </div>`);
      });
  }

  // 3. Cargar Edificios en tiempo real desde Overpass API
  let buildingLayers = L.layerGroup().addTo(map);
  let loadedBoundingBoxes = [];

  async function loadBuildingsInView() {
    const zoom = map.getZoom();
    if (zoom < 15) return; // Evitar consultas masivas a niveles de zoom bajos

    const bounds = map.getBounds();
    const south = bounds.getSouth();
    const west = bounds.getWest();
    const north = bounds.getNorth();
    const east = bounds.getEast();

    // Comprobar si este bounding box ya está cubierto aproximadamente
    const bboxStr = `${south.toFixed(3)},${west.toFixed(3)},${north.toFixed(3)},${east.toFixed(3)}`;
    if (loadedBoundingBoxes.includes(bboxStr)) return;
    loadedBoundingBoxes.push(bboxStr);

    try {
      const overpassUrl = 'https://overpass-api.de/api/interpreter';
      const query = `[out:json][timeout:10];
        (
          way(${south},${west},${north},${east})["building"];
          relation(${south},${west},${north},${east})["building"];
        );
        out geom;`;

      const response = await fetch(`${overpassUrl}?data=${encodeURIComponent(query)}`);
      if (response.ok) {
        const data = await response.json();
        const elements = data.elements || [];

        elements.forEach(el => {
          const geom = el.geometry || [];
          if (geom.length >= 3) {
            const latlngs = geom.map(pt => [pt.lat, pt.lon]);
            const tags = el.tags || {};
            const centroid = polygonCentroid(latlngs);

            const claimed = nearClaimed(centroid[0], centroid[1]);
            const baseColor = claimed ? '#f45d48' : '#078080';
            const baseFill = claimed ? 0.22 : 0.12;
            const baseWeight = claimed ? 2 : 1.5;

            const polygon = L.polygon(latlngs, {
              color: baseColor,
              weight: baseWeight,
              fillColor: baseColor,
              fillOpacity: baseFill,
              className: 'interactive-building-mesh'
            });

            polygon.on('mouseover', () => {
              polygon.setStyle({ color: '#f45d48', fillColor: '#f45d48', fillOpacity: 0.36, weight: 2.5 });
            });

            polygon.on('mouseout', () => {
              polygon.setStyle({ color: baseColor, fillColor: baseColor, fillOpacity: baseFill, weight: baseWeight });
            });

            polygon.on('click', (e) => {
              L.DomEvent.stopPropagation(e);
              openBuildingPopup(centroid, tags);
            });

            polygon.addTo(buildingLayers);
          }
        });
      }
    } catch (error) {
      console.error('Error al cargar edificios de Overpass:', error);
    }
  }

  // Cargar al finalizar el arrastre o cambio de zoom
  map.on('moveend', loadBuildingsInView);
  loadBuildingsInView(); // Carga inicial

  // 4. Clic en punto sin edificio → popup de análisis rápido
  map.on('click', (e) => {
    openBuildingPopup([e.latlng.lat, e.latlng.lng], {});
  });

  // 5. Motor de Búsqueda — usa /api/geocode (server-side, con Google API key protegida)
  const searchInput = document.getElementById('search-input');
  const searchBtn = document.getElementById('search-btn');
  const searchResults = document.getElementById('search-results');

  async function performSearch() {
    const query = searchInput.value.trim();
    if (!query || query.length < 3) return;

    searchBtn.disabled = true;
    searchBtn.textContent = '...';

    try {
      // Llamada al endpoint server-side — la API key nunca sale al cliente
      const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
      if (response.ok) {
        const result = await response.json();
        searchResults.innerHTML = '';

        if (result.source === 'error' || result.lat === null) {
          searchResults.innerHTML = '<div class="search-result-item">No se encontraron resultados</div>';
          searchResults.classList.remove('hidden');
          return;
        }

        const lat = result.lat;
        const lon = result.lon;
        const displayName = result.formatted_address || query;

        const div = document.createElement('div');
        div.className = 'search-result-item';
        div.textContent = displayName;
        div.addEventListener('click', () => {
          map.flyTo([lat, lon], 17);

          // Colocar marcador temporal
          L.circleMarker([lat, lon], {
            color: '#f45d48',
            fillColor: '#078080',
            fillOpacity: 0.85,
            radius: 6,
            weight: 2
          }).addTo(map).bindPopup(`<b>${displayName}</b><br>Haz clic en el mapa para estudiar.`).openPopup();

          searchResults.classList.add('hidden');
        });
        searchResults.appendChild(div);
        searchResults.classList.remove('hidden');
      }
    } catch (error) {
      console.error('Error al realizar búsqueda de geocodificación:', error);
    } finally {
      searchBtn.disabled = false;
      searchBtn.textContent = 'Buscar';
    }
  }

  searchBtn.addEventListener('click', performSearch);
  searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
  });

  // Cerrar resultados al hacer clic fuera
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) {
      searchResults.classList.add('hidden');
    }
  });

  // 6. Botón de Demo Directo a Teruel Norte
  document.getElementById('btn-demo-teruel').addEventListener('click', (e) => {
    L.DomEvent.stopPropagation(e);
    map.flyTo([defaultLat, defaultLon], 16);
  });
});

