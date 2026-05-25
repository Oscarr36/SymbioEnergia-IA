// symbiosis.js — Red Polígono · Simbiosis

const LAT_DEFAULT = 40.364;
const LON_DEFAULT = -1.102;

const urlParams = new URLSearchParams(location.search);
const lat = parseFloat(urlParams.get('lat') || LAT_DEFAULT);
const lon = parseFloat(urlParams.get('lon') || LON_DEFAULT);
const kwp = parseFloat(urlParams.get('kwp') || 0) || null;

document.getElementById('coords-display').textContent = `${lat.toFixed(5)}, ${lon.toFixed(5)}`;

function fmtKwh(val) {
  if (val == null) return '--';
  return val >= 1000
    ? `${(val / 1000).toFixed(0)}k`
    : String(Math.round(val));
}

function fmtEur(val) {
  if (val == null) return '--';
  return val >= 1000000
    ? `${(val / 1000000).toFixed(1)}M`
    : val >= 1000
      ? `${(val / 1000).toFixed(0)}k`
      : String(Math.round(val));
}

// ── SVG Network Visualization ───────────────────────────────────────────

function renderNetwork(neighbors, originLat, originLon) {
  const svg = document.getElementById('network-svg');
  if (!svg) return;

  const allNodes = [(originLat || lat), (originLon || lon), ...neighbors.flatMap(n => [n.lat, n.lon])];
  const minLat = Math.min(...allNodes.filter((_, i) => i % 2 === 0));
  const maxLat = Math.max(...allNodes.filter((_, i) => i % 2 === 0));
  const minLon = Math.min(...allNodes.filter((_, i) => i % 2 === 1));
  const maxLon = Math.max(...allNodes.filter((_, i) => i % 2 === 1));

  const pad = 0.005;
  const latRange = (maxLat - minLat) || 0.01;
  const lonRange = (maxLon - minLon) || 0.01;
  const cLat = (minLat + maxLat) / 2;
  const cLon = (minLon + maxLon) / 2;
  const scale = Math.max(latRange, lonRange) / 2 + pad;

  function toX(lonVal) { return 300 + (lonVal - cLon) / scale * 280; }
  function toY(latVal) { return 200 - (latVal - cLat) / scale * 260; }

  const ox = toX(originLon || lon);
  const oy = toY(originLat || lat);

  let html = '';

  // Arrows from origin to each neighbor
  neighbors.forEach(n => {
    const nx = toX(n.lon);
    const ny = toY(n.lat);
    const opacity = Math.max(0.2, (n.complementarity || 50) / 100);
    html += `<line x1="${ox}" y1="${oy}" x2="${nx}" y2="${ny}"
      class="network-viz__link" style="opacity:${opacity}" marker-end="url(#arrowhead)"/>`;
  });

  // Neighbor nodes
  neighbors.forEach(n => {
    const nx = toX(n.lon);
    const ny = toY(n.lat);
    html += `<g class="network-viz__node">
      <circle cx="${nx}" cy="${ny}" r="${8 + (n.complementarity || 50) / 25}" class="network-viz__node-circle"/>
      <text x="${nx}" y="${ny + 22}" text-anchor="middle" class="network-viz__node-label">${n.name.length > 15 ? n.name.slice(0, 14) + '…' : n.name}</text>
    </g>`;
  });

  // Origin node (bigger, highlighted)
  html += `<g class="network-viz__node">
    <circle cx="${ox}" cy="${oy}" r="14" class="network-viz__node-origin"/>
    <text x="${ox}" y="${oy + 28}" text-anchor="middle" font-weight="700" class="network-viz__node-label">Tu empresa</text>
    <text x="${ox}" y="${oy + 4}" text-anchor="middle" fill="white" font-size="16" font-weight="800">★</text>
  </g>`;

  svg.innerHTML = svg.innerHTML.split('<defs>')[0] + svg.querySelector('defs')?.outerHTML + html;
}

// ── Autosuficiencia Ring ─────────────────────────────────────────────────

function renderAutosufRing(pct) {
  const ring = document.getElementById('autosuf-ring-fill');
  const label = document.getElementById('autosuf-pct');
  const detail = document.getElementById('autosuf-pct-detail');
  if (!ring) return;

  const circumference = 2 * Math.PI * 50;
  const offset = circumference - (pct / 100) * circumference;
  ring.style.strokeDasharray = `${circumference}`;
  ring.style.strokeDashoffset = offset;
  label.textContent = `${Math.round(pct)}%`;
  if (detail) detail.textContent = `${Math.round(pct)}%`;
}

// ── Network Design ───────────────────────────────────────────────────────

function renderNetworkDesign(design) {
  const el = document.getElementById('network-design');
  if (!design) {
    el.innerHTML = '<p class="network-design__empty">Diseño de red no disponible.</p>';
    return;
  }
  el.innerHTML = `
    <div class="network-design__model">${design.model}</div>
    <p class="network-design__desc">${design.description}</p>
    <div class="network-design__specs">
      <div class="network-design__spec">
        <span class="network-design__spec-label">Capacidad total red</span>
        <span class="network-design__spec-value">${fmtKwh(design.total_capacity_kwp)} kWp</span>
      </div>
      <div class="network-design__spec">
        <span class="network-design__spec-label">Marco legal</span>
        <span class="network-design__spec-value">${design.legal_framework}</span>
      </div>
      <div class="network-design__spec">
        <span class="network-design__spec-label">Modelo suscripción</span>
        <span class="network-design__spec-value">${design.subscription_model}</span>
      </div>
    </div>
    <div class="network-design__note ${design.storage_recommended ? 'network-design__note--warn' : 'network-design__note--ok'}">
      ${design.storage_note}
    </div>
  `;
}

// ── Neighbor Cards ───────────────────────────────────────────────────────

function renderNeighbors(neighbors) {
  const list = document.getElementById('neighbor-list');
  if (!neighbors || neighbors.length === 0) {
    list.innerHTML = '<p class="neighbor-list__empty">No se detectaron empresas compatibles en el radio de 5 km.</p>';
    return;
  }
  list.innerHTML = neighbors.map(n => `
    <div class="neighbor-card ${n.registered ? 'neighbor-card--registered' : ''}">
      <div class="neighbor-card__header">
        <div>
          <div class="neighbor-card__name">${n.name}</div>
          <div class="neighbor-card__sector">${n.sector}</div>
        </div>
        <div class="neighbor-card__badge">${n.complementarity}%</div>
      </div>
      <div class="neighbor-card__dist">${n.distance_km ?? '?'} km · ${fmtKwh(n.annual_kwh)} kWh/año</div>
      <div class="neighbor-card__notes">${n.notes}</div>
      ${n.registered ? '<span class="neighbor-card__registered">✓ Registrada en la red</span>' : ''}
    </div>
  `).join('');
}

// ── HRIA ─────────────────────────────────────────────────────────────────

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

// ── Monthly Balance ──────────────────────────────────────────────────────

function openContract() {
  const company = encodeURIComponent(document.title || 'Tu empresa');
  const kwpParam = kwp ? `&kwp=${kwp}` : '';
  window.open(`/contrato-ce?lat=${lat}&lon=${lon}${kwpParam}&company=${company}`, '_blank');
}

function renderMonthlyBalance(balance) {
  const wrap = document.getElementById('balance-table-wrap');
  const summaryEl = document.getElementById('balance-summary');
  if (!balance || !balance.rows || balance.rows.length === 0) {
    wrap.innerHTML = '<p class="balance-empty">Balance mensual no disponible — se necesitan datos PVGIS.</p>';
    return;
  }

  const annualNet = balance.annual_net_kwh;
  const annualEur = balance.annual_monetary_eur;
  const sign = annualNet >= 0 ? '+' : '';

  summaryEl.innerHTML = `
    <div class="balance-kpi balance-kpi--${annualNet >= 0 ? 'surplus' : 'deficit'}">
      <span class="balance-kpi__value">${sign}${fmtKwh(annualNet)} kWh</span>
      <span class="balance-kpi__label">Balance anual neto</span>
    </div>
    <div class="balance-kpi balance-kpi--${annualEur >= 0 ? 'surplus' : 'deficit'}">
      <span class="balance-kpi__value">${sign}${fmtEur(annualEur)} €</span>
      <span class="balance-kpi__label">Valor monetario anual</span>
    </div>
    <div class="balance-kpi">
      <span class="balance-kpi__value">${balance.price_eur_per_kwh} €/kWh</span>
      <span class="balance-kpi__label">Precio de referencia</span>
    </div>
  `;

  const rows = balance.rows.map(r => `
    <tr class="${r.surplus ? 'balance-row--surplus' : 'balance-row--deficit'}">
      <td class="balance-cell--month">${r.month}</td>
      <td class="balance-cell--num">${fmtKwh(r.production_kwh)}</td>
      <td class="balance-cell--num">${fmtKwh(r.consumption_kwh)}</td>
      <td class="balance-cell--num balance-cell--net">${r.net_kwh >= 0 ? '+' : ''}${fmtKwh(r.net_kwh)}</td>
      <td class="balance-cell--num balance-cell--eur">${r.monetary_eur >= 0 ? '+' : ''}${r.monetary_eur.toFixed(0)} €</td>
      <td class="balance-cell--tag">${r.surplus ? '<span class="balance-tag balance-tag--surplus">Excedente</span>' : '<span class="balance-tag balance-tag--deficit">Compra</span>'}</td>
    </tr>
  `).join('');

  wrap.innerHTML = `
    <table class="balance-table">
      <thead>
        <tr>
          <th>Mes</th>
          <th>Producción<br><small>kWh</small></th>
          <th>Consumo red<br><small>kWh</small></th>
          <th>Neto<br><small>kWh</small></th>
          <th>Valor<br><small>€</small></th>
          <th>Estado</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="balance-note">
      Producción estimada con ${balance.kwp_origin} kWp · Radiación: PVGIS EU-JRC ·
      Precio: ${balance.price_eur_per_kwh} €/kWh (ref. OMIE media anual)
    </p>
  `;
}

// ── Footer ───────────────────────────────────────────────────────────────

function renderFooter(data) {
  const confClass = data.confidence_level?.startsWith('alta') ? 'alta' : 'media';
  document.getElementById('data-footer').innerHTML = `
    <span class="agent-badge agent-badge--source">${data.data_source}</span>
    <span class="agent-badge agent-badge--${confClass}">Confianza: ${data.confidence_level}</span>
  `;
}

// ── Main Render ─────────────────────────────────────────────────────────

function renderResults(data) {
  const neighbors = data.matching_neighbors || [];
  document.getElementById('neighbor-count').textContent = neighbors.length;
  document.getElementById('shared-kwh').textContent = fmtKwh(data.shared_annual_potential_kwh);
  document.getElementById('shared-kwh-detail').textContent = fmtKwh(data.shared_annual_potential_kwh);
  document.getElementById('total-consumption').textContent = fmtKwh(data.total_consumption_kwh);

  const pct = data.autosuficiencia_pct ?? 0;
  renderAutosufRing(pct);
  renderNetwork(neighbors, data.origin_lat, data.origin_lon);
  renderNetworkDesign(data.network_design);
  renderMonthlyBalance(data.monthly_balance);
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
  const kwpParam = kwp ? `&kwp=${kwp}` : '';
  try {
    const res = await fetch(`/api/symbiosis?lat=${lat}&lon=${lon}${kwpParam}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    renderResults(await res.json());
  } catch (err) {
    showError(err.message);
  } finally {
    document.getElementById('loading').classList.add('hidden');
  }
}

loadAnalysis();
