document.addEventListener('DOMContentLoaded', function () {
  var params = new URLSearchParams({ lat: 40.345, lon: -1.107, peakKw: 50 });

  Promise.all([
    fetch('/api/climate?' + params.toString()).then(function (r) { return r.json(); }),
    fetch('/api/climate/feasibility?' + params.toString()).then(function (r) { return r.json(); }),
  ]).then(function (results) {
    var analysis = results[0];
    var feasibility = results[1];
    var climate = analysis.climateSummary;

    document.getElementById('climateIrradiation').textContent = formatNumber(climate.annualIrradiation);
    document.getElementById('climateTemp').textContent = climate.averageTemperature;
    document.getElementById('climateWind').textContent = climate.windSpeedMs;
    document.getElementById('climateClouds').textContent = climate.cloudCoverPercentage;

    var solarCard = document.getElementById('feasibilitySolar');
    var windCard = document.getElementById('feasibilityWind');
    var solarStatus = document.getElementById('solarStatus');
    var windStatus = document.getElementById('windStatus');

    if (feasibility.solarFeasible) {
      solarCard.classList.add('feasibility__card--feasible');
      solarStatus.textContent = 'Factible';
    } else {
      solarCard.classList.add('feasibility__card--not-feasible');
      solarStatus.textContent = feasibility.solarReason;
    }

    if (feasibility.windFeasible) {
      windCard.classList.add('feasibility__card--feasible');
      windStatus.textContent = 'Factible';
    } else {
      windCard.classList.add('feasibility__card--not-feasible');
      windStatus.textContent = feasibility.windReason;
    }

    if (climate.monthlyData) {
      var labels = climate.monthlyData.map(function (d) { return d.month; });
      createChart('chartClimateIrradiation', 'bar', labels, [
        { label: 'Irradiacion (kWh/m²)', data: climate.monthlyData.map(function (d) { return d.irradiation; }), backgroundColor: '#f59e0b', borderRadius: 4 },
      ], { plugins: { legend: { display: false } }, color: '#94a3b8', scales: { x: { grid: { color: 'rgba(148,163,184,0.06)' } }, y: { grid: { color: 'rgba(148,163,184,0.06)' } } } });

      createChart('chartClimateTemp', 'line', labels, [
        { label: 'Temperatura (°C)', data: climate.monthlyData.map(function (d) { return d.temperature; }), borderColor: '#ef4444', backgroundColor: 'rgba(239,68,68,0.1)', fill: true, tension: 0.3, pointRadius: 4, pointBackgroundColor: '#ef4444' },
      ], { plugins: { legend: { display: false } }, color: '#94a3b8', scales: { x: { grid: { color: 'rgba(148,163,184,0.06)' } }, y: { grid: { color: 'rgba(148,163,184,0.06)' } } } });
    }
  }).catch(function (err) { console.error('Error:', err); });

  var navToggle = document.getElementById('navToggle');
  var navMenu = document.getElementById('navMenu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () { navMenu.classList.toggle('navbar__menu--open'); });
  }
});
