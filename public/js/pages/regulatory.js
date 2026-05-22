document.addEventListener('DOMContentLoaded', function () {
  fetch('/api/regulatory')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var grid = document.getElementById('subventionsGrid');
      grid.innerHTML = '';

      data.subventions.forEach(function (sub) {
        var card = document.createElement('div');
        card.className = 'subvention-card';
        card.style.animation = 'fadeInUp 0.5s ease forwards';
        card.innerHTML = ''
          + '<div class="subvention-card__header">'
          + '<span class="subvention-card__name">' + sub.name + '</span>'
          + '<span class="subvention-card__amount">' + (sub.maxAmount > 0 ? formatCurrency(sub.maxAmount) : 'Variable') + '</span>'
          + '</div>'
          + '<div class="subvention-card__source">' + sub.source + '</div>'
          + '<p>' + sub.requirements + '</p>'
          + '<div class="subvention-card__meta">'
          + '<span class="subvention-card__deadline">&#9200; ' + sub.deadline + ' (' + sub.daysRemaining + ' dias)</span>'
          + '<span class="subvention-card__compatible">' + sub.compatibleWith.join(', ') + '</span>'
          + '</div>';
        grid.appendChild(card);
      });

      var legislation = data.legislation;
      var rdLey = legislation.rdLey7_2026;

      var legCard = document.getElementById('legislationCard');
      legCard.innerHTML = ''
        + '<h3 class="legislation__title">' + rdLey.title + '</h3>'
        + '<p class="legislation__description">' + rdLey.description + '</p>'
        + '<h4 style="margin-bottom:0.5rem;font-size:0.9375rem">Puntos clave:</h4>'
        + '<ul class="legislation__points">'
        + rdLey.keyPoints.map(function (p) { return '<li>' + p + '</li>'; }).join('')
        + '</ul>'
        + '<div style="margin-top:1.5rem;padding-top:1.5rem;border-top:1px solid var(--color-border)">'
        + '<p style="font-size:0.8125rem;color:var(--color-text-muted)">Publicado: ' + rdLey.publicationDate + ' &middot; Efectivo: ' + rdLey.effectiveDate + '</p>'
        + '</div>';
    })
    .catch(function (err) { console.error('Error:', err); });

  var navToggle = document.getElementById('navToggle');
  var navMenu = document.getElementById('navMenu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () { navMenu.classList.toggle('navbar__menu--open'); });
  }
});
