import { SymbioScene } from '/static/js/components/scene3d.js';

let symScene = null;
let estudioChart = null;
let estudioChart2 = null;

const params = new URLSearchParams(window.location.search);
const BUILDING_LAT = parseFloat(params.get('lat')) || 40.345;
const BUILDING_LON = parseFloat(params.get('lon')) || -1.107;
const BUILDING_NAME = params.get('name') || 'Edificio seleccionado';
const BUILDING_AREA = parseFloat(params.get('area')) || 800;
const BUILDING_LEVELS = parseInt(params.get('levels')) || 1;
const BUILDING_CONSUMPTION = parseFloat(params.get('consumption')) || 150000;

function getFootprint() {
  try {
    var raw = sessionStorage.getItem('buildingFootprint');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

document.addEventListener('DOMContentLoaded', function () {
  document.getElementById('buildingName').textContent = BUILDING_NAME;
  document.getElementById('buildingCoords').textContent = BUILDING_LAT.toFixed(4) + '\u00b0N, ' + Math.abs(BUILDING_LON).toFixed(4) + '\u00b0O';
  document.getElementById('buildingArea').textContent = BUILDING_AREA.toLocaleString('es-ES') + ' m\u00b2 \u00b7 ' + BUILDING_LEVELS + ' plantas';

  var container = document.getElementById('lidarContainer');
  if (!container) return;

  symScene = new SymbioScene('lidarContainer', {
    backgroundColor: 0x87CEEB,
    buildingColor: 0x8a9aaa,
    panelColor: 0x1a6a9a,
  });
  window.symScene = symScene;
  symScene.init();

  var TYPE_COLORS = {
    industrial: 0xc4b49a, factory: 0xb8a888, warehouse: 0xd0c0a4,
    commercial: 0xe4d8c0, office: 0xccd8e8, retail: 0xe0d8c4,
    house: 0xddd8c0, apartments: 0xd8d0b8, school: 0xe8e4cc,
    church: 0xd8ccc0, hospital: 0xe8edf0, hotel: 0xdcd4c4,
    garage: 0xb0b8bc, civic: 0xdce0e8, government: 0xd4d8e0,
    university: 0xe0dcd0, farm: 0xc8c09e, yes: 0xd0ccc0
  };

  setTimeout(function () {
    var footprint = getFootprint();
    if (footprint && footprint.length >= 3) {
      var local = footprint.map(function (c) {
        var R = 6371000;
        var dlat = (c[0] - BUILDING_LAT) * Math.PI / 180;
        var dlon = (c[1] - BUILDING_LON) * Math.PI / 180;
        var x = dlon * R * Math.cos(BUILDING_LAT * Math.PI / 180);
        var z = dlat * R;
        return [x, z];
      });
      var buildingType = sessionStorage.getItem('buildingType') || 'yes';
      var bColor = TYPE_COLORS[buildingType] || 0xd0ccc0;
      symScene.buildFromFootprint(local, BUILDING_LEVELS * 4 || 6, {
        color: bColor,
        buildingType: buildingType,
        panels: true,
      });
    }

    symScene.onAnimate = function () {
      var rose = document.getElementById('compassRose');
      if (rose && symScene) {
        rose.style.transform = 'rotate(' + (-symScene.getAzimuthDeg()) + 'deg)';
      }
    };
  }, 100);

  var loading = document.getElementById('estudioLoading');
  var results = document.getElementById('estudioResults');

  function showLoading(v) {
    if (loading) loading.style.display = v ? 'flex' : 'none';
  }

  function loadStudyData() {
    showLoading(true);
    var roofArea = Math.max(50, Math.min(BUILDING_AREA, 8000));
    var consumption = Math.max(10000, BUILDING_CONSUMPTION);
    var peakKw = Math.round(roofArea * 0.15);

    Promise.all([
      fetch('/api/geo?lat=' + BUILDING_LAT + '&lon=' + BUILDING_LON + '&roofArea=' + roofArea).then(function (r) { return r.json(); }),
      fetch('/api/climate?lat=' + BUILDING_LAT + '&lon=' + BUILDING_LON + '&peakKw=' + peakKw).then(function (r) { return r.json(); }),
      fetch('/api/financial?consumption=' + consumption + '&peakKw=' + peakKw + '&battery=0').then(function (r) { return r.json(); }),
      fetch('/api/symbiosis?lat=' + BUILDING_LAT + '&lon=' + BUILDING_LON + '&consumption=' + consumption).then(function (r) { return r.json(); }),
      fetch('/api/regulatory').then(function (r) { return r.json(); }),
    ])
      .then(function (all) {
        showLoading(false);
        renderDashboard(all[0], all[1], all[2], all[3], all[4]);
      })
      .catch(function () {
        showLoading(false);
        results.innerHTML = '<div class="estudio-results__empty"><p>Error al cargar los datos</p></div>';
      });
  }

  function renderDashboard(geo, climate, financial, symbiosis, regulatory) {
    var s = geo.shadowAnalysis || {};
    var cl = climate.climateSummary || {};
    var pv = climate.pvProduction || {};
    var fi = financial || {};
    var sy = symbiosis || {};
    var rg = regulatory.subventions || [];

    var annualSaving = Math.round((s.optimalPanelArea || 0) * 0.15 * 1200 * 0.12);
    var payback = fi.paybackYears > 0 ? fi.paybackYears : (annualSaving > 0 ? Math.round(((s.optimalPanelArea || 800) * 850 * 1.15 / annualSaving) * 10) / 10 : 0);
    var co2 = Math.round((s.optimalPanelArea || 800) * 0.15 * 1200 * 0.0004);

    var app = document.getElementById('estudioResults');

    var html = '<div class="estudio-metrics">';

    html += '<div class="estudio-metric estudio-metric--solar">';
    html += '<div class="estudio-metric__header"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg><span>Solar</span></div>';
    html += '<div class="estudio-metric__value">' + (s.optimalPanelArea || 0).toLocaleString('es-ES') + ' m<sup>2</sup></div>';
    html += '<div class="estudio-metric__label">Superficie \u00f3ptima para paneles</div>';
    html += '<div class="estudio-metric__detail">' + s.sunHoursPerDay + ' h sol/d\u00eda &middot; ' + s.shadedPercentage + '% sombra</div>';
    html += '</div>';

    html += '<div class="estudio-metric estudio-metric--climate">';
    html += '<div class="estudio-metric__header"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20V10M18 20V4M6 20v-4"/></svg><span>Clima</span></div>';
    html += '<div class="estudio-metric__value">' + (cl.annualIrradiation || 0) + ' kWh/m<sup>2</sup></div>';
    html += '<div class="estudio-metric__label">Irradiaci\u00f3n anual</div>';
    html += '<div class="estudio-metric__detail">' + cl.averageTemperature + '\u00b0C &middot; ' + cl.cloudCoverPercentage + '% nubes &middot; ' + cl.windSpeedMs + ' m/s</div>';
    html += '</div>';

    html += '<div class="estudio-metric estudio-metric--financial">';
    html += '<div class="estudio-metric__header"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg><span>Financiero</span></div>';
    html += '<div class="estudio-metric__value">' + payback + ' a\u00f1os</div>';
    html += '<div class="estudio-metric__label">Recuperaci\u00f3n inversi\u00f3n</div>';
    html += '<div class="estudio-metric__detail">' + annualSaving.toLocaleString('es-ES') + ' \u20ac/a\u00f1o ahorro &middot; ' + (fi.roiPercentage || 0) + '% ROI</div>';
    html += '</div>';

    html += '<div class="estudio-metric estudio-metric--symbiosis">';
    html += '<div class="estudio-metric__header"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg><span>Simbiosis</span></div>';
    html += '<div class="estudio-metric__value">' + (sy.compatibleCompanies || 0) + '</div>';
    html += '<div class="estudio-metric__label">Empresas compat. en 5 km</div>';
    html += '<div class="estudio-metric__detail">' + Math.round(sy.annualSavingEur || 0).toLocaleString('es-ES') + ' \u20ac/a\u00f1o adicional</div>';
    html += '</div>';

    html += '<div class="estudio-metric estudio-metric--grant">';
    html += '<div class="estudio-metric__header"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg><span>Subvenciones</span></div>';
    html += '<div class="estudio-metric__value">' + rg.length + ' ayudas</div>';
    html += '<div class="estudio-metric__label">Disponibles ahora</div>';
    html += '<div class="estudio-metric__detail">Hasta ' + (rg[0] ? (rg[0].maxAmount || 0).toLocaleString('es-ES') : 0) + ' \u20ac</div>';
    html += '</div>';

    html += '<div class="estudio-metric estudio-metric--impact">';
    html += '<div class="estudio-metric__header"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-9-9"/><path d="M12 6v6l4 2"/></svg><span>Impacto</span></div>';
    html += '<div class="estudio-metric__value">' + co2.toLocaleString('es-ES') + ' t</div>';
    html += '<div class="estudio-metric__label">CO<sub>2</sub> evitado/a\u00f1o</div>';
    html += '<div class="estudio-metric__detail">Equiv. a ' + Math.round(co2 * 50) + ' \u00e1rboles</div>';
    html += '</div>';

    html += '</div>';

    html += '<div class="estudio-charts">';
    html += '<div class="estudio-chart-card"><h4>Irradiaci\u00f3n mensual (kWh/m\u00b2)</h4><canvas id="chartIrradiance"></canvas></div>';
    html += '<div class="estudio-chart-card"><h4>Producci\u00f3n solar mensual (kWh)</h4><canvas id="chartProduction"></canvas></div>';
    html += '<div class="estudio-chart-card estudio-chart-card--full"><h4>Proyecci\u00f3n flujo de caja acumulado</h4><canvas id="chartCashflow"></canvas></div>';
    html += '</div>';

    html += '<div class="estudio-grants">';
    (rg || []).forEach(function (g) {
      html += '<div class="estudio-grant-card"><div class="estudio-grant-card__name">' + (g.name || 'Ayuda') + '</div>';
      html += '<div class="estudio-grant-card__amount">' + (g.maxAmount || 0).toLocaleString('es-ES') + ' \u20ac</div>';
      html += '<div class="estudio-grant-card__deadline">' + (g.deadline || 'Sin plazo') + '</div></div>';
    });
    html += '</div>';

    app.innerHTML = html;

    if (s.monthlyIrradiance) {
      if (estudioChart) estudioChart.destroy();
      estudioChart = createChart('chartIrradiance', 'bar',
        s.monthlyIrradiance.map(function (x) { return x.month; }),
        [{ label: 'kWh/m\u00b2', data: s.monthlyIrradiance.map(function (x) { return x.kwhPerM2; }), backgroundColor: '#f59e0b', borderRadius: 4 }],
        { plugins: { legend: { display: false } }, color: '#94a3b8', scales: { x: { grid: { color: 'rgba(148,163,184,0.06)' } }, y: { grid: { color: 'rgba(148,163,184,0.06)' } } } }
      );
    }

    if (pv.monthlyProduction) {
      if (estudioChart2) estudioChart2.destroy();
      estudioChart2 = createChart('chartProduction', 'bar',
        pv.monthlyProduction.map(function (x) { return x.month; }),
        [{ label: 'kWh', data: pv.monthlyProduction.map(function (x) { return x.kwh; }), backgroundColor: '#10b981', borderRadius: 4 }],
        { plugins: { legend: { display: false } }, color: '#94a3b8', scales: { x: { grid: { color: 'rgba(148,163,184,0.06)' } }, y: { grid: { color: 'rgba(148,163,184,0.06)' } } } }
      );
    }

    if (fi.cashflowProjection) {
      createChart('chartCashflow', 'bar',
        fi.cashflowProjection.map(function (c) { return 'A\u00f1o ' + c.year; }),
        [{
          label: 'Flujo acumulado (\u20ac)',
          data: fi.cashflowProjection.map(function (c) { return c.cumulative; }),
          backgroundColor: fi.cashflowProjection.map(function (c) { return c.cumulative >= 0 ? 'rgba(16,185,129,0.7)' : 'rgba(239,68,68,0.6)'; }),
          borderRadius: 6,
        }],
        { plugins: { legend: { display: false } }, color: '#94a3b8', scales: { x: { grid: { color: 'rgba(148,163,184,0.06)' }, ticks: { font: { size: 9 } } }, y: { grid: { color: 'rgba(148,163,184,0.06)' }, ticks: { callback: function (v) { return typeof formatCurrency === 'function' ? formatCurrency(v) : v; }, font: { size: 9 } } } } }
      );
    }

    document.getElementById('kpiProduction').textContent = pv.annualProductionKwh ? pv.annualProductionKwh.toLocaleString('es-ES') + ' kWh' : '---';
    document.getElementById('kpiCo2').textContent = co2.toLocaleString('es-ES') + ' t';
  }

  loadStudyData();

  setTimeout(function () {
    var modeBtns = {
      default: document.querySelector('[data-mode="default"]'),
      irradiance: document.querySelector('[data-mode="irradiance"]'),
      shadow: document.querySelector('[data-mode="shadow"]'),
      panels: document.querySelector('[data-mode="panels"]'),
      lidar: document.querySelector('[data-mode="lidar"]'),
    };
    Object.keys(modeBtns).forEach(function (mode) {
      var btn = modeBtns[mode];
      if (!btn) return;
      btn.addEventListener('click', function () {
        Object.values(modeBtns).forEach(function (b) { if (b) b.classList.remove('estudio-controls__btn--active'); });
        btn.classList.add('estudio-controls__btn--active');
        if (symScene) symScene.setMode(mode);
      });
    });

    var timeSlider = document.getElementById('timeSlider');
    var timeDisplay = document.getElementById('timeDisplay');
    if (timeSlider && timeDisplay) {
      timeSlider.addEventListener('input', function () {
        var val = parseFloat(this.value) / 100;
        if (symScene) symScene.setTimeOfDay(val);
        var hours = 6 + val * 12;
        var h = Math.floor(hours);
        var m = Math.floor((hours - h) * 60);
        timeDisplay.textContent = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
      });
    }

    var layerConfigs = [
      { id: 'layerTerrainToggle', layer: 'terrain' },
      { id: 'layerSolarToggle', layer: 'solar' },
      { id: 'layerShadowToggle', layer: 'shadow' },
      { id: 'layerIrradiationToggle', layer: 'irradiation' },
      { id: 'layerGridToggle', layer: 'grid' },
    ];
    layerConfigs.forEach(function (cfg) {
      var el = document.getElementById(cfg.id);
      if (!el) return;
      el.addEventListener('change', function () {
        if (symScene) symScene.toggleLayer(cfg.layer, this.checked);
        var layerEl = document.getElementById('layer' + cfg.layer.charAt(0).toUpperCase() + cfg.layer.slice(1));
        if (layerEl) {
          if (this.checked) layerEl.classList.add('estudio-layer--active');
          else layerEl.classList.remove('estudio-layer--active');
        }
      });
      if (el.checked) {
        var layerEl = document.getElementById('layer' + cfg.layer.charAt(0).toUpperCase() + cfg.layer.slice(1));
        if (layerEl) layerEl.classList.add('estudio-layer--active');
      }
    });

    var togglePanels = document.getElementById('togglePanels');
    var toggleWind = document.getElementById('toggleWind');
    var panelsVisible = true;
    if (togglePanels) {
      togglePanels.addEventListener('click', function () {
        panelsVisible = !panelsVisible;
        this.classList.toggle('estudio-renewables__btn--active', panelsVisible);
        if (symScene) symScene.setPanelsVisible(panelsVisible);
      });
    }
    if (toggleWind) {
      toggleWind.addEventListener('click', function () {
        this.classList.toggle('estudio-renewables__btn--active');
      });
    }
  }, 500);
});
