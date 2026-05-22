document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('financialForm');
  if (!form) return;

  function loadFinancial(consumption, peakKw, battery) {
    var params = new URLSearchParams({ consumption: consumption, peakKw: peakKw, battery: battery });
    fetch('/api/financial?' + params.toString())
      .then(function (r) { return r.json(); })
      .then(function (data) {
        document.getElementById('finNetInvestment').textContent = formatCurrency(data.financial.netInvestment);
        document.getElementById('finAnnualSaving').textContent = formatCurrency(data.financial.annualSaving);
        document.getElementById('finPayback').textContent = data.financial.paybackYears;
        document.getElementById('finROI').textContent = data.financial.roiPercentage;

        if (data.recommendedGrant) {
          var g = data.recommendedGrant;
          document.getElementById('finGrantInfo').innerHTML = ''
            + '<p style="font-size:1.125rem;font-weight:700;color:var(--color-primary);margin:0.5rem 0">' + g.name + '</p>'
            + '<p style="font-size:0.875rem">Hasta <strong>' + formatCurrency(g.maxAmount) + '</strong> &middot; Plazo: ' + g.deadline + ' (' + g.daysRemaining + ' dias restantes)</p>'
            + '<p style="font-size:0.8125rem;color:var(--color-text-secondary)">' + g.requirements + '</p>';
        }

        if (data.financial.cashflowProjection) {
          var cf = data.financial.cashflowProjection;
          var labels = cf.map(function (c) { return 'Ano ' + c.year; });
          createChart('chartFinancialCashflow', 'bar', labels, [
            { label: 'Flujo acumulado (EUR)', data: cf.map(function (c) { return c.cumulative; }), backgroundColor: cf.map(function (c) { return c.cumulative >= 0 ? 'rgba(16,185,129,0.7)' : 'rgba(239,68,68,0.6)'; }), borderRadius: 4 },
          ], { plugins: { legend: { display: false } }, scales: { y: { ticks: { callback: function (v) { return formatCurrency(v); } } } }, color: '#94a3b8', scales: { x: { grid: { color: 'rgba(148,163,184,0.06)' } }, y: { grid: { color: 'rgba(148,163,184,0.06)' }, ticks: { callback: function (v) { return formatCurrency(v); } } } } });
        }

        if (data.scenarios) {
          var labels = data.scenarios.map(function (s) { return s.label; });
          createChart('chartFinancialScenarios', 'bar', labels, [
            { label: 'Payback (anos)', data: data.scenarios.map(function (s) { return s.paybackYears; }), backgroundColor: '#10b981', borderRadius: 4 },
            { label: 'ROI (%)', data: data.scenarios.map(function (s) { return s.roiPercentage; }), backgroundColor: '#f59e0b', borderRadius: 4 },
          ], { color: '#94a3b8', scales: { x: { grid: { color: 'rgba(148,163,184,0.06)' } }, y: { grid: { color: 'rgba(148,163,184,0.06)' } } } });
        }
      })
      .catch(function (err) { console.error('Error:', err); });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var consumption = document.getElementById('inputFinConsumption').value;
    var peakKw = document.getElementById('inputPeakKw').value;
    var battery = document.getElementById('inputBattery').value;
    loadFinancial(consumption, peakKw, battery);
  });

  loadFinancial(150000, 50, 0);

  var navToggle = document.getElementById('navToggle');
  var navMenu = document.getElementById('navMenu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () { navMenu.classList.toggle('navbar__menu--open'); });
  }
});
