// regulatory.js — Agente Normativa

const LAT_DEFAULT = 40.364;
const LON_DEFAULT = -1.102;

const urlParams = new URLSearchParams(location.search);
const lat = parseFloat(urlParams.get('lat') || LAT_DEFAULT);
const lon = parseFloat(urlParams.get('lon') || LON_DEFAULT);

document.getElementById('coords-display').textContent = `📍 ${lat.toFixed(5)}, ${lon.toFixed(5)}`;

const eurFmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

function fmtEur(val) {
  return val != null ? eurFmt.format(val) : '--';
}

function subsidyAmount(s) {
  return s.importe_max
    ? `Hasta ${fmtEur(s.importe_max)}`
    : `Hasta ${s.porcentaje_max}%`;
}

function renderSubsidies(subsidies) {
  document.getElementById('subsidy-list').innerHTML = subsidies.map(s => `
    <div class="subsidy-card">
      <div class="subsidy-card__header">
        <span class="subsidy-card__name">${s.nombre}</span>
        <span class="subsidy-card__amount">${subsidyAmount(s)}</span>
      </div>
      <div class="subsidy-card__type">${s.tipo} · Estado: ${s.estado}</div>
      <div class="subsidy-card__desc">${s.descripcion}</div>
      <div class="subsidy-card__source">${s.fuente}</div>
    </div>
  `).join('');
}

function renderFooter(data) {
  document.getElementById('data-footer').innerHTML = `
    <span class="agent-badge agent-badge--source">📡 ${data.data_source}</span>
    <span class="agent-badge agent-badge--alta">Confianza: ${data.confidence_level}</span>
  `;
}

function renderResults(data) {
  document.getElementById('max-subsidy').textContent = fmtEur(data.max_subsidy_amount_cap_eur);
  document.getElementById('regional-status').textContent = data.regional_status;

  renderSubsidies(data.eligible_subsidies || []);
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
    const res = await fetch(`/api/regulatory?lat=${lat}&lon=${lon}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    renderResults(await res.json());
  } catch (err) {
    showError(err.message);
  } finally {
    document.getElementById('loading').classList.add('hidden');
  }
}

loadAnalysis();
