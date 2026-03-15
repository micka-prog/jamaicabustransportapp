// ── Session check — allow guest OR logged in ──
const loggedInUser = sessionStorage.getItem("loggedInUser");
const isGuest = sessionStorage.getItem("guestMode") === "true";

if (!loggedInUser && !isGuest) window.location.href = "main.html";

const avatar = document.getElementById("user-avatar");
if (avatar) avatar.textContent = loggedInUser ? loggedInUser.slice(0, 2).toUpperCase() : "G";

// ── Sidebar collapse ──
const sidebar = document.getElementById('sidebar');
const mainContent = document.getElementById('main-content');
document.getElementById('collapse-btn').addEventListener('click', () => {
  sidebar.classList.toggle('collapsed');
  mainContent.classList.toggle('expanded');
});

document.querySelectorAll('.nav-item[data-page]').forEach(item => {
  item.addEventListener('click', () => window.location.href = item.dataset.page);
});

document.getElementById('logout-btn').addEventListener('click', () => {
  sessionStorage.clear();
  window.location.href = 'main.html';
});

// ── State ──
let allRoutes = [];
let activeDay = 'weekdays';

const DAY_LABELS = {
  weekdays: 'Weekdays',
  saturdays: 'Saturdays',
  sundays: 'Sundays',
  public_holidays: 'Public Holidays'
};

// ── Build schedule table ──
function buildTable(route, dayKey) {
  const rows = route.schedules[dayKey];
  if (!rows || rows.length === 0) {
    return `<div class="schedule-wrapper"><p class="no-results" style="padding:24px;">No schedule available for this day.</p></div>`;
  }
  const keys = Object.keys(rows[0]);
  return `
    <div class="schedule-wrapper">
      <table class="schedule-table">
        <thead><tr>${route.stops.map(s => `<th>${s}</th>`).join('')}</tr></thead>
        <tbody>
          ${rows.map(row =>
            `<tr>${keys.map(k =>
              `<td>${row[k] ? row[k] : '<span class="time-empty">—</span>'}</td>`
            ).join('')}</tr>`
          ).join('')}
        </tbody>
      </table>
    </div>`;
}

// ── Build route card ──
function buildCard(route, dayKey) {
  const card = document.createElement('div');
  card.className = 'route-card';
  card.dataset.name = route.name.toLowerCase();
  card.dataset.route = route.route;

  // Track button goes to guest or dashboard map depending on mode
  const mapPage = isGuest ? 'guest.html' : 'dashboard.html';

  card.innerHTML = `
    <div class="route-card-header">
      <div class="route-card-left">
        <span class="route-number">#${route.route}</span>
        <div>
          <p class="route-info-name">${route.name}</p>
          <div class="route-info-meta">
            <span>Depot: ${route.depot}</span>
            <span>Valid: ${route.valid_from} &rarr; ${route.valid_to}</span>
          </div>
        </div>
      </div>
      <button class="track-bus-btn" data-route-index="${allRoutes.indexOf(route)}">&#9650; Track Bus</button>
    </div>
    <div class="route-stops-strip">
      ${route.stops.map((s, i) =>
        `<span class="stop-name">${s}</span>${i < route.stops.length - 1 ? '<span class="stop-arrow">&#8594;</span>' : ''}`
      ).join('')}
    </div>
    <div class="schedule-body">${buildTable(route, dayKey)}</div>`;

  // Track Bus click — save route and redirect to map
  card.querySelector('.track-bus-btn').addEventListener('click', () => {
    sessionStorage.setItem('trackedRoute', JSON.stringify(route));
    window.location.href = mapPage + '#tracking-section';
  });

  return card;
}

// ── Render routes ──
function renderRoutes(routes, dayKey, query) {
  const container = document.getElementById('routes-container');
  container.innerHTML = '';
  const filtered = routes.filter(r =>
    r.name.toLowerCase().includes(query) || r.route.includes(query)
  );
  if (filtered.length === 0) {
    container.innerHTML = '<p class="no-results">No routes found.</p>';
    return;
  }
  filtered.forEach(route => container.appendChild(buildCard(route, dayKey)));
}

// ── Day filter buttons ──
document.querySelectorAll('.day-filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.day-filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    activeDay = btn.dataset.day;
    renderRoutes(allRoutes, activeDay, document.getElementById('routes-search').value.toLowerCase().trim());
  });
});

document.getElementById('routes-search').addEventListener('input', function () {
  renderRoutes(allRoutes, activeDay, this.value.toLowerCase().trim());
});

// ── Fetch routes ──
fetch('/api/routes')
  .then(res => res.json())
  .then(data => {
    allRoutes = data;
    renderRoutes(allRoutes, activeDay, '');
  })
  .catch(() => {
    document.getElementById('routes-container').innerHTML =
      '<p class="no-results" style="color:red;">Could not load routes. Is the server running?</p>';
  });