// estudio.js — Controlador de la página de estudio del edificio
// Flujo: wizard de datos → scene3d → 5 peticiones API en paralelo → renderizar resultados

import { SymbioScene } from '../components/scene3d.js';

document.addEventListener('DOMContentLoaded', () => {
  // 1. Obtener coordenadas de la URL y establecer fallbacks
  const params = new URLSearchParams(window.location.search);
  let lat = parseFloat(params.get('lat'));
  let lon = parseFloat(params.get('lon'));

  if (isNaN(lat) || isNaN(lon) || lat === 0.0 || lon === 0.0) {
    lat = 40.364000;
    lon = -1.102000;
  }

  // Actualizar badges de coordenadas
  document.getElementById('badge-lat').textContent = lat.toFixed(6);
  document.getElementById('badge-lon').textContent = lon.toFixed(6);

  // 2. Inicializar la Escena 3D
  const scene = new SymbioScene('viewer-3d');

  function _activateModeBtn(mode) {
    document.querySelectorAll('.mode-btn').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-mode') === mode);
    });
    const ll = document.getElementById('lidar-legend');
    if (ll) ll.style.display = mode === 'lidar' ? 'flex' : 'none';
  }

  // ── Wizard de datos del edificio ──────────────────────────────────────────
  const WIZARD_KEY = 'symbioenergía_wizard';
  let userKwh = null;
  const wizard = document.getElementById('estudio-wizard');

  function _loadWizardData() {
    try { return JSON.parse(localStorage.getItem(WIZARD_KEY) || 'null'); } catch { return null; }
  }

  function closeWizard(kwh) {
    userKwh = kwh || null;
    if (userKwh) localStorage.setItem(WIZARD_KEY, JSON.stringify({ kwh: userKwh, savedAt: new Date().toISOString() }));
    wizard.classList.add('wizard--hidden');
    setTimeout(() => { wizard.remove(); }, 350);
    loadAnalysis(userKwh);
  }

  // Si ya hay datos previos del wizard, saltar directamente al análisis
  const _prevWizard = _loadWizardData();
  if (_prevWizard?.kwh) {
    userKwh = _prevWizard.kwh;
    wizard.classList.add('wizard--hidden');
    setTimeout(() => { wizard.remove(); }, 10);
    // Mostrar chip "Actualizar consumo" junto al badge de coordenadas
    const coordBadge = document.querySelector('.coordinates-badge');
    if (coordBadge) {
      const chip = document.createElement('button');
      chip.className = 'update-kwh-chip glassmorphic';
      chip.title = `Consumo actual: ${new Intl.NumberFormat('es-ES').format(Math.round(userKwh))} kWh/año`;
      chip.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg> Actualizar consumo`;
      chip.addEventListener('click', () => {
        // Re-insertar el wizard
        wizard.classList.remove('wizard--hidden');
        document.body.appendChild(wizard);
      });
      coordBadge.insertAdjacentElement('afterend', chip);
    }
    loadAnalysis(userKwh);
  }

  // Tabs del wizard
  document.querySelectorAll('.wizard-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.wizard-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.wizard-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`wizard-panel-${btn.dataset.wizardTab}`).classList.add('active');
    });
  });

  // Subir factura PDF → analizar con IA
  const invoiceFile = document.getElementById('wizard-invoice-file');
  const uploadArea  = document.getElementById('wizard-upload-area');
  const statusEl    = document.getElementById('wizard-invoice-status');
  const resultEl    = document.getElementById('wizard-invoice-result');

  let extractedKwh = null;

  ['dragenter', 'dragover'].forEach(ev => uploadArea.addEventListener(ev, e => { e.preventDefault(); uploadArea.classList.add('drag-over'); }));
  ['dragleave', 'drop'].forEach(ev => uploadArea.addEventListener(ev, () => uploadArea.classList.remove('drag-over')));
  uploadArea.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files[0]) handleInvoiceFile(e.dataTransfer.files[0]); });
  invoiceFile.addEventListener('change', () => { if (invoiceFile.files[0]) handleInvoiceFile(invoiceFile.files[0]); });

  async function handleInvoiceFile(file) {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Solo se aceptan ficheros PDF.'); return;
    }
    statusEl.classList.remove('hidden');
    resultEl.classList.add('hidden');
    document.getElementById('wizard-invoice-msg').textContent = 'Analizando factura con IA...';

    const form = new FormData();
    form.append('invoice', file);

    try {
      const res = await fetch('/api/analyze-invoice', { method: 'POST', body: form });
      const data = await res.json();
      statusEl.classList.add('hidden');

      if (data.error && !data.kwh_annual) {
        resultEl.innerHTML = `<p style="color:var(--coral);font-size:.82rem">No se pudieron extraer datos. Usa el formulario manual.</p>`;
        resultEl.classList.remove('hidden');
        return;
      }

      extractedKwh = data.kwh_annual || null;
      const fmtN = n => n ? new Intl.NumberFormat('es-ES').format(Math.round(n)) : '—';
      const fmtE = n => n ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n) : '—';

      resultEl.innerHTML = `
        <div class="wizard-invoice-result__row">
          <span class="wizard-invoice-result__label">Consumo anual</span>
          <span class="wizard-invoice-result__value">${fmtN(data.kwh_annual)} kWh</span>
        </div>
        <div class="wizard-invoice-result__row">
          <span class="wizard-invoice-result__label">Coste anual estimado</span>
          <span class="wizard-invoice-result__value">${fmtE(data.cost_annual_eur)}</span>
        </div>
        ${data.tariff ? `<div class="wizard-invoice-result__row">
          <span class="wizard-invoice-result__label">Tarifa</span>
          <span class="wizard-invoice-result__value">${data.tariff}</span>
        </div>` : ''}
        <p class="wizard-invoice-result__confidence">Confianza: ${data.confidence || 'media'}</p>`;
      resultEl.classList.remove('hidden');
    } catch {
      statusEl.classList.add('hidden');
      resultEl.innerHTML = `<p style="color:var(--coral);font-size:.82rem">Error al comunicarse con el servidor.</p>`;
      resultEl.classList.remove('hidden');
    }
  }

  document.getElementById('wizard-skip').addEventListener('click', () => closeWizard(null));

  document.getElementById('wizard-submit').addEventListener('click', () => {
    const activeTab = document.querySelector('.wizard-tab.active')?.dataset?.wizardTab;
    let kwh = null;
    if (activeTab === 'manual') {
      const raw = parseFloat(document.getElementById('wizard-kwh').value);
      kwh = !isNaN(raw) && raw > 0 ? raw : null;
    } else {
      kwh = extractedKwh;
    }
    closeWizard(kwh);
  });
  // ──────────────────────────────────────────────────────────────────────────

  // Helper de formateo de moneda en Euros
  const eurFormatter = new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0
  });

  // Helper de formateo de números genéricos
  const numFormatter = new Intl.NumberFormat('es-ES');

  // Helper: actualizar status de agente
  function _setAgentStatus(agent, state) {
    const el = document.getElementById(`status-${agent}`);
    if (!el) return;
    el.className = `agent-status agent-status--${state}`;
  }

  // ID del análisis guardado — se actualiza en loadAnalysis y lo usa el botón LLM
  let currentAnalysisId = null;

  // 3. Orquestador de peticiones en paralelo
  async function loadAnalysis(kwh) {
    try {
      // Estado de carga inicial
      document.getElementById('building-name').textContent = 'Escaneando cubierta...';
      document.getElementById('transparency-confidence').textContent = 'Analizando...';

      const AGENT_TIMEOUT_MS = 18000;

      const fetchJson = url => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), AGENT_TIMEOUT_MS);
        return fetch(url, { signal: ctrl.signal })
          .then(r => {
            clearTimeout(timer);
            if (!r.ok) throw new Error(`HTTP ${r.status}`);
            return r.json();
          })
          .catch(e => {
            clearTimeout(timer);
            const msg = e.name === 'AbortError' ? 'Timeout (>18s)' : e.message;
            console.warn(`[agente] ${url} → ${msg}`);
            return { status: "error", message: msg };
          });
      };

      const kwhParam = kwh ? `&kwh=${Math.round(kwh)}` : '';

      // Peticiones en paralelo a los 6 Agentes de IA — se renderizan al completarse
      const [geo, climate, symbiosis, regulatory, financial, renewables] = await Promise.all([
        fetchJson(`/api/geo?lat=${lat}&lon=${lon}`),
        fetchJson(`/api/climate?lat=${lat}&lon=${lon}`),
        fetchJson(`/api/symbiosis?lat=${lat}&lon=${lon}`),
        fetchJson(`/api/regulatory?lat=${lat}&lon=${lon}`),
        fetchJson(`/api/financial?lat=${lat}&lon=${lon}${kwhParam}`),
        fetchJson(`/api/renewables?lat=${lat}&lon=${lon}`)
      ]);

      // 3b. Guardar análisis en BD (silencioso — no bloquea el render)
      fetch('/api/analysis/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat, lon,
          kwh_annual: kwh,
          geo: geo.status !== 'error' ? geo : null,
          climate: climate.status !== 'error' ? climate : null,
          financial: financial.status !== 'error' ? financial : null,
          symbiosis: symbiosis.status !== 'error' ? symbiosis : null,
        }),
      }).then(r => r.json()).then(d => {
        if (d.analysis_id) currentAnalysisId = d.analysis_id;
      }).catch(() => {});

      // 4. Renderizar Agente 1: Geo / LiDAR
      if (geo.status !== 'error') {
        document.getElementById('building-name').textContent = geo.building_name || 'Nave Industrial (Teruel)';

        const loc = geo.location || {};
        const prov = geo.province || {};
        if (loc.municipio || prov.nombre) {
          const badge = document.getElementById('province-badge');
          badge.style.display = 'block';
          const parts = [];
          if (loc.municipio) parts.push(loc.municipio);
          if (prov.nombre) parts.push(prov.nombre);
          document.getElementById('location-display').textContent = parts.join(', ');
        }

        document.getElementById('transparency-source').textContent = geo.data_source || 'Overpass API';
        
        const confidenceBadge = document.getElementById('transparency-confidence');
        confidenceBadge.textContent = geo.confidence_level || 'alta';
        if (geo.confidence_level && geo.confidence_level.includes('simul')) {
          confidenceBadge.style.background = 'rgba(245, 158, 11, 0.15)';
          confidenceBadge.style.color = 'var(--color-warning)';
        } else {
          confidenceBadge.style.background = 'rgba(16, 185, 129, 0.15)';
          confidenceBadge.style.color = 'var(--color-success)';
        }

        document.getElementById('geo-total-area').textContent = `${numFormatter.format(geo.total_area_m2)} m²`;
        document.getElementById('geo-usable-area').textContent = `${numFormatter.format(geo.usable_area_m2)} m²`;
        document.getElementById('geo-slope').textContent = `${geo.roof_slope_deg}°`;
        document.getElementById('geo-capacity').textContent = `${numFormatter.format(geo.solar_capacity_kwp)} kWp`;
        document.getElementById('geo-height').textContent = geo.building_height_m;
        
        let orientacionText = 'Sur';
        if (geo.roof_orientation_deg !== 180) {
          orientacionText = `${geo.roof_orientation_deg}°`;
        }
        document.getElementById('geo-orientation').textContent = `${orientacionText} (Óptimo)`;

        // Construir modelo 3D y cargar Nube LiDAR
        if (geo.footprint_coords && geo.footprint_coords.length >= 3) {
          scene.buildFromFootprint(geo.footprint_coords, geo.building_height_m, lat, lon);
        } else if (geo.usable_area_m2 > 0) {
          // Fallback: rectángulo proporcional derivado del área útil (relación 5:3)
          const side = Math.sqrt(geo.usable_area_m2 / 1.5);
          const hw = (side * 0.75) / 2, hd = (side * 0.5) / 2;
          const rect = [
            { lat: lat - hd / 111132, lon: lon - hw / 85000 },
            { lat: lat - hd / 111132, lon: lon + hw / 85000 },
            { lat: lat + hd / 111132, lon: lon + hw / 85000 },
            { lat: lat + hd / 111132, lon: lon - hw / 85000 },
          ];
          scene.buildFromFootprint(rect, geo.building_height_m, lat, lon);
        }
        if (geo.lidar_point_cloud) {
          scene.loadLidarPointCloud(geo.lidar_point_cloud);
        }
        _setAgentStatus('geo', 'done');
      } else {
        document.getElementById('building-name').textContent = 'Nave Industrial (Error)';
        document.getElementById('transparency-confidence').textContent = 'Error';
        _setAgentStatus('geo', 'error');
      }

      // 5. Renderizar Agente 2: Clima
      if (climate.status !== 'error') {
        document.getElementById('climate-yield').textContent = `${numFormatter.format(climate.solar_annual_kwh_per_kwp)} kWh/kWp`;
        document.getElementById('climate-hours').textContent = `${numFormatter.format(climate.annual_hours_sun)} h`;
        document.getElementById('climate-temp').textContent = `${climate.avg_temp_c} °C`;
        document.getElementById('climate-rain').textContent = `${climate.precipitation_days} días`;

        // Renderizar gráfico de irradiación mensual
        if (climate.solar_monthly_kwh_per_kwp) {
          const ctx = document.getElementById('monthlyChart').getContext('2d');
          if (window.myMonthlyChart) {
            window.myMonthlyChart.destroy();
          }
          window.myMonthlyChart = new Chart(ctx, {
            type: 'line',
            data: {
              labels: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
              datasets: [{
                label: 'Radiación (kWh/kWp)',
                data: climate.solar_monthly_kwh_per_kwp,
                borderColor: '#078080',
                backgroundColor: 'rgba(7, 128, 128, 0.08)',
                borderWidth: 2,
                tension: 0.35,
                fill: true,
                pointBackgroundColor: '#f45d48',
                pointBorderColor: '#078080',
                pointHoverRadius: 6,
                pointRadius: 4
              }]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { display: false },
                tooltip: {
                  backgroundColor: 'rgba(255, 255, 254, 0.98)',
                  titleColor: '#078080',
                  bodyColor: '#232323',
                  borderColor: 'rgba(7, 128, 128, 0.15)',
                  borderWidth: 1
                }
              },
              scales: {
                x: {
                  grid: { color: 'rgba(35, 35, 35, 0.05)' },
                  ticks: { color: '#8c8c8c', font: { family: 'General Sans, system-ui, sans-serif' } }
                },
                y: {
                  grid: { color: 'rgba(35, 35, 35, 0.05)' },
                  ticks: { color: '#8c8c8c', font: { family: 'General Sans, system-ui, sans-serif' } }
                }
              }
            }
          });
        }
        _setAgentStatus('clima', 'done');
      }

      // 6. Renderizar Agente 3: Simbiosis
      if (symbiosis.status !== 'error') {
        document.getElementById('simbiosis-shared-potential').textContent = `${numFormatter.format(symbiosis.shared_annual_potential_kwh)} kWh/año`;
        
        // Cargar lista de vecinos
        const neighborsList = document.getElementById('neighbors-list');
        neighborsList.innerHTML = '';
        if (symbiosis.matching_neighbors && symbiosis.matching_neighbors.length > 0) {
          symbiosis.matching_neighbors.forEach(n => {
            const card = document.createElement('div');
            card.className = 'neighbor-card glassmorphic';
            card.innerHTML = `
              <div class="neighbor-card__header">
                <span class="neighbor-card__name"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M3 9h6"/><path d="M3 15h6"/></svg>${n.name}</span>
                <span class="neighbor-card__comp">${n.complementarity}% Afinidad</span>
              </div>
              <div class="neighbor-card__meta">
                <span>Sector: <b>${n.sector}</b></span>
                <span>Distancia: <b>${n.distance_km} km</b></span>
              </div>
              <p class="neighbor-card__notes">${n.notes}</p>
            `;
            neighborsList.appendChild(card);
          });
        } else {
          neighborsList.innerHTML = `<p class="empty-message">No se encontraron naves en un radio de ${symbiosis.max_radius_km} km con perfiles compatibles.</p>`;
        }

        // Cargar score e informe HRIA
        const hria = symbiosis.hria_assessment;
        if (hria) {
          const scoreEl = document.getElementById('hria-score');
          scoreEl.textContent = `${hria.hria_score}/100`;
          
          if (hria.hria_score >= 85) {
            scoreEl.style.color = 'var(--color-success)';
          } else if (hria.hria_score >= 70) {
            scoreEl.style.color = 'var(--color-warning)';
          } else {
            scoreEl.style.color = 'var(--color-error)';
          }

          const risksList = document.getElementById('hria-risks');
          risksList.innerHTML = '';
          hria.risks_evaluated.forEach(r => {
            const rItem = document.createElement('div');
            rItem.className = 'risk-item';
            
            let impactClass = 'risk-badge--low';
            if (r.impact.toLowerCase() === 'alto') impactClass = 'risk-badge--high';
            if (r.impact.toLowerCase() === 'medio') impactClass = 'risk-badge--med';

            rItem.innerHTML = `
              <div class="risk-item__title">
                <span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-2px;margin-right:4px"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>${r.risk}</span>
                <span class="risk-badge ${impactClass}">${r.impact}</span>
              </div>
              <p class="risk-item__mitigation"><b>Acción correctora:</b> ${r.mitigation}</p>
            `;
            risksList.appendChild(rItem);
          });
        }
        _setAgentStatus('simbiosis', 'done');
      }

      // 7. Renderizar Agente 4: Normativa (Subvenciones + Proyectos Europeos)
      if (regulatory.status !== 'error') {
        document.getElementById('regulatory-status').textContent = regulatory.regional_status;
        document.getElementById('regulatory-max-cap').textContent = eurFormatter.format(regulatory.max_subsidy_amount_cap_eur);

        // Listar convocatorias nacionales/regionales
        const subsidiesList = document.getElementById('subsidies-list');
        subsidiesList.innerHTML = '';
        if (regulatory.eligible_subsidies && regulatory.eligible_subsidies.length > 0) {
          regulatory.eligible_subsidies.forEach(s => {
            const card = document.createElement('div');
            card.className = 'subsidy-card glassmorphic';
            const limitText = s.importe_max ? eurFormatter.format(s.importe_max) : 'Sin límite';
            card.innerHTML = `
              <div class="subsidy-card__header">
                <span class="subsidy-card__title">${s.nombre}</span>
                <span class="subsidy-card__badge subsidy-card__badge--open">${s.estado}</span>
              </div>
              <p class="subsidy-card__desc">${s.descripcion}</p>
              <div class="subsidy-card__footer">
                <span>Cob.: <b>${s.porcentaje_max}%</b> | Tope: <b>${limitText}</b></span>
                <span class="subsidy-card__source">${s.fuente}</span>
              </div>
            `;
            subsidiesList.appendChild(card);
          });
        }

        // Proyectos europeos
        if (regulatory.european_projects && regulatory.european_projects.length > 0) {
          const euMaxEl = document.getElementById('eu-max-cap');
          if (euMaxEl) euMaxEl.textContent = eurFormatter.format(regulatory.european_max_eur || 0);

          const euList = document.getElementById('eu-projects-list');
          if (euList) {
            euList.innerHTML = '';
            regulatory.european_projects.forEach(p => {
              const card = document.createElement('div');
              card.className = 'eu-card';
              const odsHtml = (p.ods || []).map(o =>
                `<span class="eu-ods-badge">${o}</span>`
              ).join('');
              const limitText = p.importe_max ? `hasta ${eurFormatter.format(p.importe_max)}` : 'Sin límite';
              card.innerHTML = `
                <div class="eu-card__header">
                  <span class="eu-card__name">${p.nombre}</span>
                  <span class="eu-card__pct">${p.porcentaje_max}% · ${limitText}</span>
                </div>
                <p class="eu-card__desc">${p.descripcion}</p>
                <div class="eu-card__footer">
                  <div class="eu-card__ods">${odsHtml}</div>
                  <span class="eu-card__status">${p.estado}</span>
                </div>
              `;
              euList.appendChild(card);
            });
          }
        }

        _setAgentStatus('normativa', 'done');
      }

      // 8. Renderizar Agente 5: Financiero
      if (financial.status !== 'error') {
        document.getElementById('fin-sizing').textContent = `${numFormatter.format(financial.recommended_capacity_kwp)} kWp`;
        document.getElementById('fin-investment').textContent = eurFormatter.format(financial.total_investment_eur);
        document.getElementById('fin-subsidy').textContent = eurFormatter.format(financial.subsidy_amount_eur);
        document.getElementById('fin-net-investment').textContent = eurFormatter.format(financial.net_investment_eur);

        const paybackYears = financial.payback_years_with_subsidy;
        document.getElementById('fin-payback-with').textContent = `${paybackYears} años`;
        document.getElementById('fin-payback-without').textContent = `${financial.payback_years_without_subsidy} años`;
        document.getElementById('fin-npv').textContent = eurFormatter.format(financial.npv_15_years_eur);
        document.getElementById('fin-irr').textContent = `${financial.irr_15_years_percent}%`;

        // Callout heroes
        document.getElementById('fin-payback-with-hero').textContent = `${paybackYears}a`;
        document.getElementById('fin-savings-hero').textContent = eurFormatter.format(financial.annual_savings_net_eur);

        // Financiación
        const fs = financial.financing_scenario;
        if (fs) {
          document.getElementById('fin-own-cap').textContent = eurFormatter.format(fs.own_capital_eur);
          document.getElementById('fin-loan-amount').textContent = eurFormatter.format(fs.loan_amount_eur);
          document.getElementById('fin-loan-rate').textContent = fs.loan_interest_rate_percent;
          document.getElementById('fin-annual-pay').textContent = eurFormatter.format(fs.annual_loan_payment_eur);
        }

        _setAgentStatus('financiero', 'done');

        // Breve destello en modo paneles para mostrar la instalación calculada
        if (scene) {
          scene.setMode('paneles');
          _activateModeBtn('paneles');
          setTimeout(() => {
            scene.setMode('general');
            _activateModeBtn('general');
          }, 2800);
        }
      } else {
        _setAgentStatus('financiero', 'error');
      }

      // 9. Renderizar Agente 6: Renovables
      if (renewables && renewables.status !== 'error') {
        _renderRenewables(renewables);
        _setAgentStatus('renovables', 'done');
      } else {
        _setAgentStatus('renovables', 'error');
      }

      // ── Banner hero de resultados clave ──────────────────────────────────
      _renderHeroBanner(geo, climate, financial);

    } catch (e) {
      console.error('Error orquestando resultados de agentes:', e);
      document.getElementById('building-name').textContent = 'Error de conexión';
    }
  }

  // ── Clasificacion → clase CSS de badge ──────────────────────────────────
  function _classToModifier(cls) {
    const map = {
      'Excelente': 'excellent',
      'Muy Bueno': 'very-good',
      'Bueno': 'good',
      'Moderado': 'moderate',
      'Alto': 'high',
      'Moderado-Alto': 'moderate',
      'Bajo-Moderado': 'low',
      'Bajo': 'low',
    };
    return map[cls] || 'moderate';
  }

  // ── Renderizador del agente Renovables ──────────────────────────────────
  function _renderRenewables(data) {
    const solar = data.solar || {};
    const wind = data.wind || {};
    const biomass = data.biomass || {};
    const miniHydro = data.mini_hydro || {};
    const grid = data.grid || {};
    const mix = data.recommended_mix || [];

    // --- Solar ---
    const solarAnnual = solar.annual_kwh_per_kwp;
    const solarIrrad = solar.irradiation_kwh_m2;
    document.getElementById('renew-solar-class').textContent = solar.classification || '--';
    document.getElementById('renew-solar-class').className =
      `renew-card__badge renew-badge--solar renew-badge--${_classToModifier(solar.classification)}`;
    document.getElementById('renew-solar-annual').textContent =
      solarAnnual != null ? `${numFormatter.format(Math.round(solarAnnual))} kWh/kWp` : '--';
    document.getElementById('renew-solar-irrad').textContent =
      solarIrrad != null ? `${numFormatter.format(Math.round(solarIrrad))} kWh/m²` : '--';
    document.getElementById('renew-solar-angle').textContent =
      solar.optimal_angle_deg != null ? `${solar.optimal_angle_deg}°` : '--';
    document.getElementById('renew-solar-elev').textContent =
      solar.elevation_m != null ? `${numFormatter.format(Math.round(solar.elevation_m))} m` : '--';
    const solarLink = document.getElementById('renew-solar-source-link');
    if (solarLink && solar.data_source) {
      solarLink.textContent = solar.data_source;
    }

    // --- Eolica ---
    document.getElementById('renew-wind-class').textContent = wind.classification || '--';
    document.getElementById('renew-wind-class').className =
      `renew-card__badge renew-badge--wind renew-badge--${_classToModifier(wind.classification)}`;
    document.getElementById('renew-wind-speed').textContent =
      wind.mean_speed_m_s != null ? `${wind.mean_speed_m_s} m/s` : '--';
    document.getElementById('renew-wind-yield').textContent =
      wind.annual_kwh_per_kw != null ? `${numFormatter.format(wind.annual_kwh_per_kw)} kWh/kW` : '--';
    document.getElementById('renew-wind-desc').textContent = wind.description || '--';

    // --- Biomasa ---
    document.getElementById('renew-biomass-class').textContent = biomass.classification || '--';
    document.getElementById('renew-biomass-class').className =
      `renew-card__badge renew-badge--biomass renew-badge--${_classToModifier(biomass.classification)}`;
    document.getElementById('renew-biomass-potential').textContent = biomass.potential || '--';

    // --- Mini-hidro ---
    const hydroViable = miniHydro.viable;
    const hydroClass = hydroViable ? 'Posible' : 'No viable';
    document.getElementById('renew-hydro-class').textContent = hydroClass;
    document.getElementById('renew-hydro-class').className =
      `renew-card__badge renew-badge--${hydroViable ? 'hydro-ok' : 'hydro-no'}`;
    document.getElementById('renew-hydro-notes').textContent = miniHydro.notes || '--';

    // --- Red electrica ---
    document.getElementById('renew-grid-co2').textContent =
      grid.co2_intensity_g_kwh != null ? `${grid.co2_intensity_g_kwh} gCO₂/kWh` : '--';
    document.getElementById('renew-grid-price').textContent =
      grid.electricity_price_eur_mwh != null ? `${grid.electricity_price_eur_mwh} EUR/MWh` : '--';
    document.getElementById('renew-grid-pct').textContent =
      grid.renewable_pct != null ? `${grid.renewable_pct}%` : '--';
    const gridSourceEl = document.getElementById('renew-grid-source');
    if (gridSourceEl && grid.data_source) gridSourceEl.textContent = grid.data_source;

    // --- Mix recomendado ---
    const mixList = document.getElementById('renew-mix-list');
    mixList.innerHTML = '';
    if (mix.length > 0) {
      mix.forEach(item => {
        const card = document.createElement('div');
        card.className = 'renew-mix-card glassmorphic';
        const lcoe = item.estimated_lcoe_eur_kwh != null
          ? `LCOE est.: <b>${item.estimated_lcoe_eur_kwh.toFixed(3)} EUR/kWh</b>`
          : '';
        card.innerHTML = `
          <div class="renew-mix-card__header">
            <span class="renew-mix-card__priority">#${item.priority}</span>
            <span class="renew-mix-card__tech">${item.technology}</span>
          </div>
          <p class="renew-mix-card__rationale">${item.rationale}</p>
          ${lcoe ? `<div class="renew-mix-card__lcoe">${lcoe}</div>` : ''}
        `;
        mixList.appendChild(card);
      });
    } else {
      mixList.innerHTML = '<p class="empty-message">No hay datos suficientes para recomendar un mix.</p>';
    }
  }

  function _renderHeroBanner(geo, climate, financial) {
    const existing = document.getElementById('analysis-hero');
    if (existing) existing.remove();

    const savings = financial?.annual_savings_net_eur;
    const payback = financial?.payback_years_with_subsidy;
    const capacity = financial?.recommended_capacity_kwp;
    const co2 = geo?.co2_savings_t_year ?? climate?.co2_savings_t_year ?? null;

    if (!savings && !payback) return;

    const fmtEur = n => n != null ? new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n) : '—';
    const fmtN = n => n != null ? new Intl.NumberFormat('es-ES').format(Math.round(n)) : '—';

    const banner = document.createElement('div');
    banner.id = 'analysis-hero';
    banner.className = 'analysis-hero glassmorphic';
    banner.innerHTML = `
      <div class="analysis-hero__kpi">
        <span class="analysis-hero__value">${fmtEur(savings)}</span>
        <span class="analysis-hero__label">Ahorro anual</span>
      </div>
      <div class="analysis-hero__divider"></div>
      <div class="analysis-hero__kpi">
        <span class="analysis-hero__value">${payback != null ? payback + ' años' : '—'}</span>
        <span class="analysis-hero__label">Payback c/subvención</span>
      </div>
      <div class="analysis-hero__divider"></div>
      <div class="analysis-hero__kpi">
        <span class="analysis-hero__value">${capacity != null ? fmtN(capacity) + ' kWp' : '—'}</span>
        <span class="analysis-hero__label">Capacidad instalada</span>
      </div>
      ${co2 != null ? `<div class="analysis-hero__divider"></div>
      <div class="analysis-hero__kpi">
        <span class="analysis-hero__value">${fmtN(co2)} t</span>
        <span class="analysis-hero__label">CO₂ evitado/año</span>
      </div>` : ''}
    `;

    // Insertar encima del sidebar
    const sidebar = document.querySelector('.analysis-sidebar');
    if (sidebar) sidebar.insertAdjacentElement('beforebegin', banner);
  }

  // ── Renderer de informe IA estructurado ──────────────────────────────────
  const SECTION_META = {
    resumen:         { label: 'Diagnóstico',     color: 'teal'   },
    solar:           { label: 'Solar',           color: 'teal'   },
    financiero:      { label: 'Financiero',      color: 'coral'  },
    recomendaciones: { label: 'Acciones',        color: 'teal'   },
    subvenciones:    { label: 'Subvenciones',    color: 'coral'  },
    riesgos:         { label: 'Riesgos',         color: 'amber'  },
  };

  function buildAiReport(report) {
    const nivel = report.nivel_oportunidad || 'MEDIO';
    const nivelClass = { ALTO: 'alto', MEDIO: 'medio', BAJO: 'bajo' }[nivel] || 'medio';

    const seccionesHtml = (report.secciones || []).map(s => {
      const meta = SECTION_META[s.tipo] || { label: s.tipo, color: 'teal' };
      const destacadoHtml = s.destacado
        ? `<div class="ai-section__destacado">${s.destacado}</div>`
        : '';
      const textoHtml = s.texto
        ? `<p class="ai-section__texto">${s.texto}</p>`
        : '';
      const itemsHtml = Array.isArray(s.items) && s.items.length
        ? `<ul class="ai-section__items">${s.items.map(i => `<li>${i}</li>`).join('')}</ul>`
        : '';
      return `
        <div class="ai-section ai-section--${meta.color}">
          <span class="ai-section__label">${meta.label}</span>
          <h4 class="ai-section__title">${s.titulo}</h4>
          ${destacadoHtml}${textoHtml}${itemsHtml}
        </div>`;
    }).join('');

    const conclusionHtml = report.conclusion
      ? `<div class="ai-conclusion">${report.conclusion}</div>`
      : '';

    return `
      <div class="ai-report">
        <div class="ai-report__header">
          <span class="ai-report__titulo">${report.titulo || 'Informe IA'}</span>
          <span class="ai-report__nivel ai-nivel--${nivelClass}">${nivel}</span>
        </div>
        <div class="ai-report__sections">${seccionesHtml}</div>
        ${conclusionHtml}
      </div>`;
  }

  function buildFallbackReport(text) {
    return `<div class="ai-report ai-report--plain"><p>${text.replace(/\n/g, '<br>')}</p></div>`;
  }

  // 9b. Botón Generar informe IA
  document.getElementById('btn-llm-report-geo')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-llm-report-geo');
    const container = document.getElementById('llm-report-geo');
    btn.disabled = true;
    btn.textContent = 'Generando...';
    container.classList.remove('hidden');
    container.innerHTML = '<div class="ai-loading"><span class="ai-loading__dot"></span>Consultando SymbioBot...</div>';
    try {
      const locationData = {
        lat, lon,
        municipio: document.getElementById('location-display')?.textContent || 'Desconocido',
        superficie_total:  document.getElementById('geo-total-area')?.textContent || '',
        superficie_util:   document.getElementById('geo-usable-area')?.textContent || '',
        capacidad_solar:   document.getElementById('geo-capacity')?.textContent || '',
        pendiente:         document.getElementById('geo-slope')?.textContent || '',
        sizing_recomendado: document.getElementById('fin-sizing')?.textContent || '',
        payback_con_ayuda:  document.getElementById('fin-payback-with')?.textContent || '',
        inversion_neta:     document.getElementById('fin-net-investment')?.textContent || '',
      };
      const res = await fetch('/api/llm/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ analysis_type: 'informe_ejecutivo', location_data: locationData, analysis_id: currentAnalysisId })
      });
      const data = await res.json();
      if (data.structured && data.report) {
        container.innerHTML = buildAiReport(data.report);
      } else {
        container.innerHTML = buildFallbackReport(data.response || 'Error al generar informe.');
      }
    } catch (e) {
      container.innerHTML = `<div class="ai-report ai-report--plain ai-error">Error de conexión: ${e.message}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = 'Regenerar informe IA';
    }
  });

  // ── Persistencia localStorage — "Mi Empresa" ──────────────────────────────
  const STORAGE_KEY = 'symbioenergía_empresa';

  function _loadSavedCompany() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null'); } catch { return null; }
  }

  function _updateSaveBar(saved) {
    const btn = document.getElementById('btn-save-company');
    const lbl = document.getElementById('save-company-label');
    if (!btn || !lbl) return;
    if (saved) {
      btn.textContent = 'Empresa guardada';
      btn.className = 'save-company-btn save-company-btn--saved';
      lbl.textContent = `Guardada: ${saved.nombre || 'Esta ubicación'} · ${saved.lat?.toFixed(4)}, ${saved.lon?.toFixed(4)}`;
    } else {
      btn.textContent = 'Guardar como Mi Empresa';
      btn.className = 'save-company-btn';
      lbl.textContent = '';
    }
  }

  // Solo mostrar "guardada" si las coordenadas coinciden con el edificio actual
  const _initialSaved = _loadSavedCompany();
  const _savedMatchesCurrent = _initialSaved &&
    Math.abs((_initialSaved.lat || 0) - lat) < 0.0005 &&
    Math.abs((_initialSaved.lon || 0) - lon) < 0.0005;
  _updateSaveBar(_savedMatchesCurrent ? _initialSaved : null);

  document.getElementById('btn-save-company')?.addEventListener('click', async () => {
    const current = _loadSavedCompany();
    if (current && current.lat === lat && current.lon === lon) {
      localStorage.removeItem(STORAGE_KEY);
      _updateSaveBar(null);
      return;
    }
    const nombre = document.getElementById('building-name')?.textContent || 'Empresa';

    // Extraer capacidad solar (ej: "847 kWp" → 847)
    const capacidadText = document.getElementById('geo-capacity')?.textContent || '';
    const capacidadNum = parseFloat(capacidadText.replace(/[^\d.,]/g, '').replace(',', '.')) || null;

    const data = {
      nombre,
      lat,
      lon,
      savedAt: new Date().toISOString(),
      superficie: document.getElementById('geo-total-area')?.textContent || '',
      capacidad: capacidadText,
      payback: document.getElementById('fin-payback-with')?.textContent || '',
      subvencion: document.getElementById('fin-subsidy')?.textContent || ''
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    _updateSaveBar(data);
    document.getElementById('save-company-label').innerHTML +=
      ' · <a href="/mi-empresa" style="color:var(--leaf);text-decoration:underline;font-size:0.8rem">Ver mi panel →</a>';

    // Registrar en la red SymbioEnergia (BD pública)
    try {
      const payload = {
        name: nombre,
        lat,
        lon,
        annual_kwh: null,
        solar_capacity_kwp: capacidadNum,
      };
      const res = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const result = await res.json();
        console.info('[SymbioEnergia] Empresa registrada en la red, id:', result.id);
      }
    } catch (err) {
      console.warn('[SymbioEnergia] Error al registrar en la red:', err.message);
    }

    // Sincronizar datos con el perfil del usuario autenticado
    try {
      const savingsText = document.getElementById('fin-savings-hero')?.textContent || '';
      const _parseEur = s => parseFloat(s.replace(/[^\d.,]/g, '').replace(/\./g, '').replace(',', '.')) || null;
      const savingsNum = _parseEur(savingsText);
      const paybackText = document.getElementById('fin-payback-with')?.textContent || '';
      const paybackNum = parseFloat(paybackText.replace(/[^\d.,]/g, '').replace(',', '.')) || null;
      const subsidyText = document.getElementById('fin-subsidy')?.textContent || '';
      const subsidyNum = _parseEur(subsidyText);
      const surfaceText = document.getElementById('geo-total-area')?.textContent || '';
      const surfaceNum = _parseEur(surfaceText);

      const profilePayload = {
        company_name: nombre,
        lat,
        lon,
        solar_capacity_kwp: capacidadNum,
        annual_savings_eur: savingsNum,
        payback_years: paybackNum,
        subsidy_eur: subsidyNum,
        surface_m2: surfaceNum,
      };
      await fetch('/api/user/company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profilePayload),
      });
    } catch (err) {
      // No autenticado o error — silencioso
    }
  });

  // La carga la dispara el wizard al cerrarse (closeWizard → loadAnalysis(kwh))

  // 9. Controlador de Pestañas (Tabs Sidebar)
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanes = document.querySelectorAll('.tab-pane');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');

      // Remover activo de botones
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Ocultar todas las pestañas y mostrar la deseada
      tabPanes.forEach(pane => {
        pane.classList.remove('active');
        if (pane.id === `pane-${targetTab}`) {
          pane.classList.add('active');
        }
      });
    });
  });

  // 10. Controlador de Modos Visuales del Visor 3D
  const modeButtons = document.querySelectorAll('.mode-btn');
  const lidarLegend = document.getElementById('lidar-legend');

  modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const selectedMode = btn.getAttribute('data-mode');
      modeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      scene.setMode(selectedMode);
      if (lidarLegend) {
        lidarLegend.style.display = selectedMode === 'lidar' ? 'flex' : 'none';
      }
    });
  });
});
