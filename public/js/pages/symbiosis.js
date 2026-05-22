document.addEventListener('DOMContentLoaded', function () {
  var params = new URLSearchParams({ lat: 40.345, lon: -1.107, consumption: 150000 });

  fetch('/api/symbiosis?' + params.toString())
    .then(function (r) { return r.json(); })
    .then(function (data) {
      document.getElementById('symbiosisAnnualSaving').textContent = formatCurrency(data.savings.annualSavingEur);
      document.getElementById('symbiosisCount').textContent = data.savings.compatibleCompanies;

      var grid = document.getElementById('companiesGrid');
      grid.innerHTML = '';

      data.savings.companies.forEach(function (c) {
        var isCompatible = c.peakHours !== '08:00-16:00' && c.monthlyConsumptionKwh < 150000;
        var card = document.createElement('div');
        card.className = 'company-card';
        card.innerHTML = ''
          + '<div class="company-card__name">' + c.name + '</div>'
          + '<div class="company-card__detail">' + c.sector + ' &middot; ' + c.distance + ' km</div>'
          + '<div class="company-card__detail">Consumo: ' + formatNumber(c.monthlyConsumptionKwh) + ' kWh/mes</div>'
          + '<div class="company-card__detail">Pico: ' + c.peakHours + '</div>'
          + (isCompatible ? '<span class="company-card__compatible">Perfil complementario</span>' : '');
        grid.appendChild(card);
      });

      var mapContainer = document.getElementById('symbiosisMap');
      var placeholder = mapContainer.querySelector('.symbiosis-map__placeholder');
      if (placeholder) {
        var companies = data.savings.companies;
        placeholder.innerHTML = ''
          + '<span class="symbiosis-map__icon">&#128204;</span>'
          + '<p>' + companies.length + ' empresas encontradas en el area</p>'
          + '<p class="symbiosis-map__hint">Radio de 5 km &middot; RD-ley 7/2026</p>'
          + '<div style="margin-top:1rem;font-size:0.8125rem;text-align:left">'
          + companies.map(function (c) {
            var compat = c.peakHours !== '08:00-16:00' && c.monthlyConsumptionKwh < 150000;
            return '<div style="display:flex;align-items:center;gap:0.5rem;padding:0.25rem 0">'
              + '<span style="width:8px;height:8px;border-radius:50%;background:' + (compat ? '#10b981' : '#64748b') + '"></span>'
              + c.name + ' (' + c.distance + ' km)</div>';
          }).join('')
          + '</div>';
      }
    })
    .catch(function (err) { console.error('Error:', err); });

  var navToggle = document.getElementById('navToggle');
  var navMenu = document.getElementById('navMenu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () { navMenu.classList.toggle('navbar__menu--open'); });
  }
});
