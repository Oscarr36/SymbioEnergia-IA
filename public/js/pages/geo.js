import { SymbioScene } from '/static/js/components/scene3d.js';

var symScene = null;

document.addEventListener('DOMContentLoaded', function () {
  var container = document.getElementById('lidarContainer');
  if (!container) return;

  symScene = new SymbioScene('lidarContainer', {
    backgroundColor: 0x87CEEB,
    buildingColor: 0x8a9aaa,
    panelColor: 0x1a6a9a,
  });
  window.symScene = symScene;
  symScene.init();

  var panelInfoCard = document.getElementById('panelInfoCard');
  var panelInfoContent = document.getElementById('panelInfoContent');
  var buildingInfoCard = document.getElementById('buildingInfoCard');
  var buildingInfoContent = document.getElementById('buildingInfoContent');

  symScene.onPanelClick = function (panelData) {
    if (!panelData) { panelInfoCard.style.display = 'none'; return; }
    panelInfoCard.style.display = 'block';
    var statusLabel = panelData.status === 'active' ? 'Activo' : 'Advertencia';
    var statusColor = panelData.status === 'active' ? '#10b981' : '#f59e0b';
    panelInfoContent.innerHTML = [
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.75rem">',
      '<span style="font-size:0.8125rem;font-weight:600">Panel ' + panelData.id + '</span>',
      '<span style="font-size:0.6875rem;padding:2px 8px;border-radius:999px;background:' + statusColor + '20;color:' + statusColor + ';font-weight:600">' + statusLabel + '</span>',
      '</div>',
      '<div class="panel-popup__row"><span class="panel-popup__label">Producci\u00f3n</span><span class="panel-popup__data" style="color:#10b981">' + (typeof formatNumber === 'function' ? formatNumber(panelData.production) : panelData.production) + ' W</span></div>',
      '<div class="panel-popup__row"><span class="panel-popup__label">Eficiencia</span><span class="panel-popup__data">' + (panelData.efficiency * 100) + '%</span></div>',
      '<div class="panel-popup__row"><span class="panel-popup__label">Temperatura</span><span class="panel-popup__data">' + panelData.temperature + '&deg;C</span></div>',
      '<div class="panel-popup__row"><span class="panel-popup__label">Voltaje</span><span class="panel-popup__data">' + panelData.voltage + ' V</span></div>',
      '<div class="panel-popup__row"><span class="panel-popup__label">Corriente</span><span class="panel-popup__data">' + panelData.current + ' A</span></div>',
      '<div style="margin-top:0.75rem;padding-top:0.75rem;border-top:1px solid var(--color-border)">',
      '<div style="font-size:0.6875rem;color:var(--color-text-muted)">Fila ' + (panelData.row + 1) + ' &middot; Columna ' + (panelData.col + 1) + '</div></div>',
    ].join('');
  };

  symScene.onBuildingSelect = function (data) {
    if (!data) { buildingInfoCard.style.display = 'none'; return; }
    buildingInfoCard.style.display = 'block';
    buildingInfoContent.innerHTML = [
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:0.5rem">',
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 22v-4h6v4"/></svg>',
      '<span style="font-size:0.8125rem;font-weight:600">' + data.name + '</span>',
      '</div>',
      '<div class="panel-popup__row" style="padding-top:0.5rem;border-top:1px solid var(--color-border)"><span class="panel-popup__label">Cubierta</span><span class="panel-popup__data">' + data.roofArea + ' m\u00b2</span></div>',
      '<div class="panel-popup__row"><span class="panel-popup__label">Dimensiones</span><span class="panel-popup__data">' + data.width + ' x ' + data.depth + ' m</span></div>',
      '<div class="panel-popup__row"><span class="panel-popup__label">Altura</span><span class="panel-popup__data">' + data.height + ' m</span></div>',
      '<div style="margin-top:0.5rem;padding-top:0.5rem;border-top:1px solid var(--color-border);font-size:0.6875rem;color:var(--color-text-muted)">',
      'Paneles colocados autom\u00e1ticamente en la cubierta</div>',
    ].join('');
    var raInput = document.getElementById('inputRoofArea');
    if (raInput) raInput.value = data.roofArea;
    if (typeof updateLocation === 'function') {
      updateLocation(window.activeLat || 40.345, window.activeLon || -1.107);
    }
  };

  var modeBtns = {
    default: document.getElementById('btnModeDefault'),
    irradiance: document.getElementById('btnModeIrradiance'),
    shadow: document.getElementById('btnModeShadow'),
    panels: document.getElementById('btnModePanels'),
    lidar: document.getElementById('btnModeLidar'),
  };
  Object.keys(modeBtns).forEach(function (mode) {
    var btn = modeBtns[mode];
    if (!btn) return;
    btn.addEventListener('click', function () {
      Object.values(modeBtns).forEach(function (b) { if (b) b.classList.remove('geo-viewer__btn--active'); });
      btn.classList.add('geo-viewer__btn--active');
      symScene.setMode(mode);
    });
  });

  var timeSlider = document.getElementById('timeSlider');
  var timeDisplay = document.getElementById('timeDisplay');
  if (timeSlider && timeDisplay) {
    timeSlider.addEventListener('input', function () {
      var val = parseFloat(this.value) / 100;
      symScene.setTimeOfDay(val);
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
    el.addEventListener('change', function () { symScene.toggleLayer(cfg.layer, this.checked); });
  });
});
