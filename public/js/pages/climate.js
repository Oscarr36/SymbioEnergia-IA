// climate.js — Agente Clima

const LAT_DEFAULT = 40.364;
const LON_DEFAULT = -1.102;
const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const PEAK_MONTHS = new Set([4, 5, 6, 7, 8]);

const urlParams = new URLSearchParams(location.search);
const lat = parseFloat(urlParams.get('lat') || LAT_DEFAULT);
const lon = parseFloat(urlParams.get('lon') || LON_DEFAULT);

document.getElementById('coords-display').textContent = `📍 ${lat.toFixed(5)}, ${lon.toFixed(5)}`;

function fmt(val, decimals = 1) {
  return val != null ? Number(val).toFixed(decimals) : '--';
}

function renderChart(monthly) {
  const ctx = document.getElementById('solar-chart').getContext('2d');
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: MONTHS,
      datasets: [{
        label: 'kWh/kWp',
        data: monthly,
        backgroundColor: monthly.map((_, i) =>
          PEAK_MONTHS.has(i) ? 'rgba(245,158,11,0.7)' : 'rgba(0,212,255,0.4)'
        ),
        borderColor: monthly.map((_, i) =>
          PEAK_MONTHS.has(i) ? 'rgba(245,158,11,1)' : 'rgba(0,212,255,0.8)'
        ),
        borderWidth: 1,
        borderRadius: 4,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: { label: ctx => `${ctx.parsed.y.toFixed(1)} kWh/kWp` },
        },
      },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#94a3b8', font: { size: 11 } } },
        y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#94a3b8', font: { size: 11 } }, beginAtZero: true },
      },
    },
  });
}

function renderFooter(data) {
  const confClass = data.confidence_level?.startsWith('alta') ? 'alta' : 'media';
  document.getElementById('data-footer').innerHTML = `
    <span class="agent-badge agent-badge--source">📡 ${data.data_source}</span>
    <span class="agent-badge agent-badge--${confClass}">Confianza: ${data.confidence_level}</span>
  `;
}

function renderResults(data) {
  document.getElementById('solar-annual').textContent = fmt(data.solar_annual_kwh_per_kwp, 0);
  document.getElementById('hours-sun').textContent = fmt(data.annual_hours_sun, 0);
  document.getElementById('avg-temp').textContent = fmt(data.avg_temp_c);
  document.getElementById('rain-days').textContent = data.precipitation_days ?? '--';
  document.getElementById('wind-speed').textContent = fmt(data.wind_speed_m_s);

  document.getElementById('results').classList.remove('hidden');
  renderFooter(data);
  renderChart(data.solar_monthly_kwh_per_kwp || []);
}

function showError(msg) {
  const el = document.getElementById('error');
  el.textContent = `Error al obtener datos: ${msg}`;
  el.classList.remove('hidden');
}

async function loadAnalysis() {
  try {
    const res = await fetch(`/api/climate?lat=${lat}&lon=${lon}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    renderResults(await res.json());
  } catch (err) {
    showError(err.message);
  } finally {
    document.getElementById('loading').classList.add('hidden');
  }
}

async function loadWeather() {
  try {
    const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
    if (!res.ok) return;
    const data = await res.json();
    const c = data.current;
    if (!c) return;
    const fmt = (v, d = 1) => v != null ? parseFloat(v).toFixed(d) : '--';
    document.getElementById('w-temp').textContent      = fmt(c.temperature_2m);
    document.getElementById('w-humidity').textContent  = c.relative_humidity_2m ?? '--';
    document.getElementById('w-cloud').textContent     = c.cloud_cover ?? '--';
    document.getElementById('w-radiation').textContent = fmt(c.direct_radiation, 0);
    document.getElementById('w-wind').textContent      = fmt(c.wind_speed_10m);
    document.getElementById('w-description').textContent = c.weather_description ?? '';
    document.getElementById('weather-widget').classList.remove('hidden');
  } catch (_) {}
}

Promise.allSettled([loadAnalysis(), loadWeather()]);
