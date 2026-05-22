// geo.js — Agente Geo-Scanner

const LAT_DEFAULT = 40.364;
const LON_DEFAULT = -1.102;

const urlParams = new URLSearchParams(location.search);
const lat = parseFloat(urlParams.get('lat') || LAT_DEFAULT);
const lon = parseFloat(urlParams.get('lon') || LON_DEFAULT);

document.getElementById('coords-display').textContent = `📍 ${lat.toFixed(5)}, ${lon.toFixed(5)}`;

function fmt(val, decimals = 1) {
  return val != null ? Number(val).toFixed(decimals) : '--';
}

function renderFooter(data) {
  const confClass = data.confidence_level?.startsWith('alta') ? 'alta' : 'media';
  let extra = '';
  if (data.location?.municipio) {
    extra += `<span class="agent-badge agent-badge--source">📍 ${data.location.municipio}, ${data.location.provincia}</span>`;
  }
  if (data.province?.nombre) {
    extra += `<span class="agent-badge agent-badge--accent">🗺️ ${data.province.nombre}</span>`;
  }
  document.getElementById('data-footer').innerHTML = `
    <span class="agent-badge agent-badge--source">📡 ${data.data_source}</span>
    <span class="agent-badge agent-badge--${confClass}">Confianza: ${data.confidence_level}</span>
    ${extra}
  `;
}

function drawLidar(points) {
  const canvas = document.getElementById('lidar-canvas');
  const ctx = canvas.getContext('2d');

  canvas.width = canvas.offsetWidth * window.devicePixelRatio;
  canvas.height = canvas.offsetHeight * window.devicePixelRatio;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

  const W = canvas.offsetWidth;
  const H = canvas.offsetHeight;

  if (!points || points.length === 0) return;

  const xs = points.map(p => p[0]);
  const ys = points.map(p => p[1]);
  const zs = points.map(p => p[2]);

  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const zRange = maxZ - minZ || 1;

  const padding = 24;
  const scaleX = (W - padding * 2) / (maxX - minX || 1);
  const scaleY = (H - padding * 2) / (maxY - minY || 1);
  const scale = Math.min(scaleX, scaleY);

  const offsetX = padding + ((W - padding * 2) - (maxX - minX) * scale) / 2;
  const offsetY = padding + ((H - padding * 2) - (maxY - minY) * scale) / 2;

  ctx.fillStyle = '#0a0e1a';
  ctx.fillRect(0, 0, W, H);

  for (const [x, y, z] of points) {
    const cx = offsetX + (x - minX) * scale;
    const cy = offsetY + (maxY - y) * scale;
    const zNorm = (z - minZ) / zRange;

    let r, g, b, a;
    if (zNorm < 0.05) {
      r = 74; g = 85; b = 104; a = 0.5;
    } else if (zNorm < 0.75) {
      r = 59; g = 130; b = 246; a = 0.5 + zNorm * 0.4;
    } else {
      r = 245; g = 158; b = 11; a = 0.7 + zNorm * 0.3;
    }

    ctx.fillStyle = `rgba(${r},${g},${b},${a})`;
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderResults(data) {
  document.getElementById('total-area').textContent = fmt(data.total_area_m2, 0);
  document.getElementById('usable-area').textContent = fmt(data.usable_area_m2, 0);
  document.getElementById('height').textContent = fmt(data.building_height_m);
  document.getElementById('slope').textContent = fmt(data.roof_slope_deg);
  document.getElementById('orientation').textContent = fmt(data.roof_orientation_deg, 0);
  document.getElementById('solar-capacity').textContent = fmt(data.solar_capacity_kwp);
  document.getElementById('building-name').textContent = data.building_name || 'Edificio Industrial';

  document.getElementById('results').classList.remove('hidden');
  renderFooter(data);

  requestAnimationFrame(() => drawLidar(data.lidar_point_cloud));
}

function showError(msg) {
  const el = document.getElementById('error');
  el.textContent = `Error al obtener datos: ${msg}`;
  el.classList.remove('hidden');
}

async function loadAnalysis() {
  try {
    const res = await fetch(`/api/geo?lat=${lat}&lon=${lon}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    renderResults(await res.json());
  } catch (err) {
    showError(err.message);
  } finally {
    document.getElementById('loading').classList.add('hidden');
  }
}

loadAnalysis();
