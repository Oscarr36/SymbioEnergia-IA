// financial.js — Agente Financiero

const LAT_DEFAULT = 40.364;
const LON_DEFAULT = -1.102;
const KWH_DEFAULT = 185000;

const urlParams = new URLSearchParams(location.search);
const lat = parseFloat(urlParams.get('lat') || LAT_DEFAULT);
const lon = parseFloat(urlParams.get('lon') || LON_DEFAULT);
const kwh = parseFloat(urlParams.get('kwh') || KWH_DEFAULT);

document.getElementById('coords-display').textContent =
  `📍 ${lat.toFixed(5)}, ${lon.toFixed(5)} · ${kwh.toLocaleString('es-ES')} kWh/año`;

const eurFmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

function fmtEur(val) {
  return val != null ? eurFmt.format(val) : '--';
}

function fmt(val, decimals = 1) {
  return val != null ? Number(val).toFixed(decimals) : '--';
}

function fmtNum(val) {
  return val != null ? Math.round(val).toLocaleString('es-ES') : '--';
}

function renderFinancing(scenario) {
  document.getElementById('financing-detail').innerHTML = `
    <div class="financing-item">
      <span class="financing-item__label">Préstamo (70%)</span>
      <span class="financing-item__value">${fmtEur(scenario.loan_amount_eur)}</span>
    </div>
    <div class="financing-item">
      <span class="financing-item__label">Capital propio (30%)</span>
      <span class="financing-item__value">${fmtEur(scenario.own_capital_eur)}</span>
    </div>
    <div class="financing-item">
      <span class="financing-item__label">Cuota anual préstamo</span>
      <span class="financing-item__value">${fmtEur(scenario.annual_loan_payment_eur)}</span>
    </div>
    <div class="financing-item">
      <span class="financing-item__label">Plazo</span>
      <span class="financing-item__value">${scenario.loan_period_years} años</span>
    </div>
    <div class="financing-item">
      <span class="financing-item__label">Tipo de interés</span>
      <span class="financing-item__value">${scenario.loan_interest_rate_percent}%</span>
    </div>
  `;
}

function renderFooter(data) {
  document.getElementById('data-footer').innerHTML = `
    <span class="agent-badge agent-badge--source">📡 ${data.data_source}</span>
    <span class="agent-badge agent-badge--alta">Confianza: ${data.confidence_level}</span>
  `;
}

function renderResults(data) {
  document.getElementById('capacity').textContent = fmt(data.recommended_capacity_kwp);
  document.getElementById('generation').textContent = fmtNum(data.annual_generation_kwh);
  document.getElementById('investment').textContent = fmtEur(data.total_investment_eur);
  document.getElementById('subsidy').textContent = fmtEur(data.subsidy_amount_eur);
  document.getElementById('net-investment').textContent = fmtEur(data.net_investment_eur);
  document.getElementById('payback-gross').textContent = fmt(data.payback_years_without_subsidy);
  document.getElementById('payback-net').textContent = fmt(data.payback_years_with_subsidy);
  document.getElementById('npv').textContent = fmtEur(data.npv_15_years_eur);
  document.getElementById('irr').textContent = fmt(data.irr_15_years_percent);
  document.getElementById('savings').textContent = fmtEur(data.annual_savings_net_eur);

  if (data.financing_scenario) renderFinancing(data.financing_scenario);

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
    const res = await fetch(`/api/financial?lat=${lat}&lon=${lon}&kwh=${kwh}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    renderResults(await res.json());
  } catch (err) {
    showError(err.message);
  } finally {
    document.getElementById('loading').classList.add('hidden');
  }
}

loadAnalysis();
