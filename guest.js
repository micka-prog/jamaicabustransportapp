sessionStorage.setItem("guestMode", "true");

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

document.getElementById('login-prompt-btn').addEventListener('click', () => {
  window.location.href = 'main.html';
});

function getDayKey() {
  const d = new Date().getDay();
  if (d === 0) return 'sundays';
  if (d === 6) return 'saturdays';
  return 'weekdays';
}

const map = L.map('map').setView([17.9800, -76.8700], 12);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

let markers = [];

function clearMarkers() {
  markers.forEach(m => map.removeLayer(m));
  markers = [];
}

function plotRoute(route) {
  clearMarkers();
  if (!route.stop_coords || route.stop_coords.length === 0) return;

  document.getElementById('status-route').textContent = `#${route.route} ${route.name}`;
  document.getElementById('status-stops').textContent = route.stops.length + ' stops';
  document.getElementById('status-depot').textContent = route.depot;
  document.getElementById('map-badge').textContent = '● ROUTE ' + route.route;
  document.getElementById('banner-title').textContent = `Route #${route.route} — ${route.name}`;
  document.getElementById('banner-sub').textContent = route.stops.join(' → ');

  const bounds = [];
  const dayKey = getDayKey();
  const schedule = route.schedules[dayKey] || [];
  const stopKeys = schedule.length > 0 ? Object.keys(schedule[0]) : [];

  route.stop_coords.forEach((stop, i) => {
    const isFirst = i === 0;
    const isLast = i === route.stop_coords.length - 1;
    const size = isFirst || isLast ? 18 : 13;
    const bg = isFirst || isLast ? '#ffd700' : '#0a0a0a';
    const border = isFirst || isLast ? '#000' : '#ffd700';

    const icon = L.divIcon({
      className: '',
      html: `<div style="background:${bg};border:2px solid ${border};border-radius:50%;width:${size}px;height:${size}px;"></div>`,
      iconSize: [size, size],
      iconAnchor: [size/2, size/2]
    });

    // Get scheduled times for this stop
    const stopKey = stopKeys[i] || null;
    let timesHtml = '';
    if (stopKey && schedule.length > 0) {
      const times = schedule.map(trip => trip[stopKey]).filter(t => t);
      if (times.length > 0) {
        timesHtml = `<br><span style="font-size:0.8em;color:#555;">Today: ${times.slice(0,5).join(', ')}${times.length > 5 ? '...' : ''}</span>`;
      }
    }

    const marker = L.marker(stop.coords, { icon })
      .addTo(map)
      .bindTooltip(`<b>${stop.name}</b>${timesHtml}`, { permanent: false, direction: 'top', offset: [0, -10] })
      .bindPopup(`<b>${stop.name}</b><br>Stop ${i + 1} of ${route.stop_coords.length}${timesHtml}`);

    markers.push(marker);
    bounds.push(stop.coords);
  });

  // No line — markers only
  if (bounds.length > 0) map.fitBounds(bounds, { padding: [40, 40] });
}

const trackedRouteRaw = sessionStorage.getItem('trackedRoute');
if (trackedRouteRaw) {
  try { plotRoute(JSON.parse(trackedRouteRaw)); }
  catch (e) { console.error('Could not parse tracked route'); }
} else {
  const defaultSpots = [
    { name: 'Kingston City Centre', coords: [17.9971, -76.7936] },
    { name: 'Half-Way-Tree',        coords: [18.0120, -76.7958] },
    { name: 'Portmore',             coords: [17.9520, -76.9480] },
    { name: 'Cross Roads',          coords: [18.0056, -76.7889] },
  ];
  defaultSpots.forEach(spot => {
    L.circleMarker(spot.coords, {
      radius: 8, fillColor: '#ffd700', color: '#000', weight: 2, fillOpacity: 0.9
    }).addTo(map)
      .bindTooltip(spot.name, { permanent: false, direction: 'top' })
      .bindPopup(`<b>${spot.name}</b>`);
  });
}