// symbiosis.js — Agente Simbiosis

const LAT_DEFAULT = 40.364;
const LON_DEFAULT = -1.102;

const urlParams = new URLSearchParams(location.search);
const lat = parseFloat(urlParams.get('lat') || LAT_DEFAULT);
const lon = parseFloat(urlParams.get('lon') || LON_DEFAULT);

document.getElementById('coords-display').textContent = `📍 ${lat.toFixed(5)}, ${lon.toFixed(5)}`;

function fmtKwh(val) {
  if (val == null) return '--';
  return val >= 1000
    ? `${(val / 1000).toFixed(0)}k`
    : String(Math.round(val));
}

function renderNeighbors(neighbors) {
  const list = document.getElementById('neighbor-list');
  if (!neighbors || neighbors.length === 0) {
    list.innerHTML = '<p class="neighbor-list__empty">No se detectaron empresas compatibles en el radio de 5 km.</p>';
    return;
  }
  list.innerHTML = neighbors.map(n => `
    <div class="neighbor-card">
      <div>
        <div class="neighbor-card__name">${n.name}</div>
        <div class="neighbor-card__sector">${n.sector}</div>
      </div>
      <div>
        <div class="neighbor-card__badge">${n.complementarity}% compatibilidad</div>
        <div class="neighbor-card__dist">${n.distance_km ?? '?'} km · ${fmtKwh(n.annual_kwh)} kWh/año</div>
      </div>
      <div class="neighbor-card__notes">${n.notes}</div>
    </div>
  `).join('');
}

function renderHria(hria) {
  document.getElementById('hria-score').textContent = hria.hria_score ?? '--';
  document.getElementById('hria-transparency').textContent = hria.declaracion_de_transparencia || '';

  document.getElementById('hria-list').innerHTML = (hria.risks_evaluated || []).map(r => `
    <div class="hria-item ${r.impact === 'Medio' ? 'hria-item--medium' : ''}">
      <div class="hria-item__risk">${r.risk}</div>
      <div class="hria-item__impact">Impacto: ${r.impact}</div>
      <div class="hria-item__mitigation">${r.mitigation}</div>
    </div>
  `).join('');
}

function renderFooter(data) {
  const confClass = data.confidence_level?.startsWith('alta') ? 'alta' : 'media';
  document.getElementById('data-footer').innerHTML = `
    <span class="agent-badge agent-badge--source">📡 ${data.data_source}</span>
    <span class="agent-badge agent-badge--${confClass}">Confianza: ${data.confidence_level}</span>
  `;
}

function renderResults(data) {
  const neighbors = data.matching_neighbors || [];
  document.getElementById('neighbor-count').textContent = neighbors.length;
  document.getElementById('shared-kwh').textContent = fmtKwh(data.shared_annual_potential_kwh);

  renderNeighbors(neighbors);
  if (data.hria_assessment) renderHria(data.hria_assessment);

  document.getElementById('results').classList.remove('hidden');
  renderFooter(data);
}

function showError(msg) {
  const el = document.getElementById('error');
  el.textContent = `Error al obtener datos: ${msg}`;
  el.classList.remove('hidden');
}

async function loadAnalysis() {
  try {
    const res = await fetch(`/api/symbiosis?lat=${lat}&lon=${lon}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    renderResults(await res.json());
  } catch (err) {
    showError(err.message);
  } finally {
    document.getElementById('loading').classList.add('hidden');
  }
}

loadAnalysis();
