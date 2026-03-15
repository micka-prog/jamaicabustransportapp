// ── Session check ──
const loggedInUser = sessionStorage.getItem("loggedInUser");
if (!loggedInUser) window.location.href = "main.html";
document.getElementById("user-name").textContent = loggedInUser || "Traveller";
document.getElementById("user-avatar").textContent = loggedInUser
  ? loggedInUser.slice(0, 2).toUpperCase()
  : "JT";

// ── Sidebar collapse ──
const sidebar = document.getElementById("sidebar");
const mainContent = document.getElementById("main-content");
const collapseBtn = document.getElementById("collapse-btn");

collapseBtn.addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
  mainContent.classList.toggle("expanded");
});

document.querySelectorAll(".nav-item[data-section]").forEach((item) => {
  item.addEventListener("click", () => {
    document
      .querySelectorAll(".nav-item")
      .forEach((i) => i.classList.remove("active"));
    item.classList.add("active");
    const section = document.getElementById(item.dataset.section + "-section");
    if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

// ── Helpers ──
function getDayKey() {
  const d = new Date().getDay();
  if (d === 0) return "sundays";
  if (d === 6) return "saturdays";
  return "weekdays";
}

function parseTime(timeStr) {
  if (!timeStr) return null;
  const [time, period] = timeStr.split(" ");
  let [h, m] = time.split(":").map(Number);
  if (period === "PM" && h !== 12) h += 12;
  if (period === "AM" && h === 12) h = 0;
  return h * 60 + m;
}

function nowMins() {
  const n = new Date();
  return n.getHours() * 60 + n.getMinutes();
}

// ── Leaflet Map ──
const map = L.map("map").setView([17.98, -76.87], 12);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}).addTo(map);

let mapMarkers = [];

function clearMarkers() {
  mapMarkers.forEach((m) => map.removeLayer(m));
  mapMarkers = [];
}

function plotRoute(route) {
  clearMarkers();
  if (!route.stop_coords || route.stop_coords.length === 0) return;

  // Update banner and status bar
  document.getElementById("status-route").textContent =
    `#${route.route} ${route.name}`;
  document.getElementById("status-stops").textContent =
    route.stops.length + " stops";
  document.getElementById("map-badge").textContent = "● ROUTE " + route.route;
  document.getElementById("banner-title").textContent =
    `Route #${route.route} — ${route.name}`;
  document.getElementById("banner-sub").textContent = route.stops.join(" → ");

  const bounds = [];
  const dayKey = getDayKey();
  const schedule = route.schedules[dayKey] || [];
  const stopKeys = schedule.length > 0 ? Object.keys(schedule[0]) : [];

  route.stop_coords.forEach((stop, i) => {
    const isFirst = i === 0;
    const isLast = i === route.stop_coords.length - 1;
    const size = isFirst || isLast ? 18 : 13;
    const bg = isFirst || isLast ? "#ffd700" : "#0a0a0a";
    const border = isFirst || isLast ? "#000" : "#ffd700";

    const icon = L.divIcon({
      className: "",
      html: `<div style="background:${bg};border:2px solid ${border};border-radius:50%;width:${size}px;height:${size}px;"></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });

    // Get all scheduled times for this stop
    const stopKey = stopKeys[i] || null;
    let timesHtml = "";
    if (stopKey && schedule.length > 0) {
      const times = schedule.map((trip) => trip[stopKey]).filter((t) => t);
      if (times.length > 0) {
        timesHtml = `<br><span style="font-size:0.8em;color:#555;">Today: ${times.slice(0, 5).join(", ")}${times.length > 5 ? "..." : ""}</span>`;
      }
    }

    const tooltipContent = `<b>${stop.name}</b>${timesHtml}`;
    const popupContent = `<b>${stop.name}</b><br>Stop ${i + 1} of ${route.stop_coords.length}${timesHtml}`;

    const marker = L.marker(stop.coords, { icon })
      .addTo(map)
      .bindTooltip(tooltipContent, {
        permanent: false,
        direction: "top",
        offset: [0, -10],
      })
      .bindPopup(popupContent);

    mapMarkers.push(marker);
    bounds.push(stop.coords);
  });

  // No line — markers only
  if (bounds.length > 0) map.fitBounds(bounds, { padding: [40, 40] });

  startNotifTracking(route);
}

// Load tracked route
const trackedRouteRaw = sessionStorage.getItem("trackedRoute");
if (trackedRouteRaw) {
  try {
    plotRoute(JSON.parse(trackedRouteRaw));
  } catch (e) {
    console.error("Could not parse tracked route");
  }
} else {
  const defaultSpots = [
    { name: "Kingston City Centre", coords: [17.9971, -76.7936] },
    { name: "Half-Way-Tree", coords: [18.012, -76.7958] },
    { name: "Portmore", coords: [17.952, -76.948] },
    { name: "Cross Roads", coords: [18.0056, -76.7889] },
  ];
  defaultSpots.forEach((spot) => {
    L.circleMarker(spot.coords, {
      radius: 8,
      fillColor: "#ffd700",
      color: "#000",
      weight: 2,
      fillOpacity: 0.9,
    })
      .addTo(map)
      .bindTooltip(spot.name, { permanent: false, direction: "top" })
      .bindPopup(`<b>${spot.name}</b>`);
  });
}

// ── Top Up Popup ──
const topupOverlay = document.getElementById("topup-overlay");
const topupBtn = document.getElementById("topup-btn");
const topupClose = document.getElementById("topup-close");
const topupSubmit = document.getElementById("topup-submit");

topupBtn.addEventListener("click", () => topupOverlay.classList.add("active"));
topupClose.addEventListener("click", () =>
  topupOverlay.classList.remove("active"),
);
topupOverlay.addEventListener("click", (e) => {
  if (e.target === topupOverlay) topupOverlay.classList.remove("active");
});

document.querySelectorAll(".amount-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    document
      .querySelectorAll(".amount-chip")
      .forEach((c) => c.classList.remove("selected"));
    chip.classList.add("selected");
    document.getElementById("topup-amount").value = chip.dataset.amount;
  });
});

document.getElementById("topup-card").addEventListener("input", function () {
  let val = this.value.replace(/\D/g, "").substring(0, 16);
  this.value = val.match(/.{1,4}/g)?.join(" ") || val;
});

document.getElementById("topup-expiry").addEventListener("input", function () {
  let val = this.value.replace(/\D/g, "").substring(0, 4);
  if (val.length >= 2) val = val.slice(0, 2) + " / " + val.slice(2);
  this.value = val;
});

topupSubmit.addEventListener("click", () => {
  const amount = document.getElementById("topup-amount").value;
  const name = document.getElementById("topup-name").value.trim();
  const card = document.getElementById("topup-card").value.replace(/\s/g, "");
  const expiry = document.getElementById("topup-expiry").value.trim();
  const cvv = document.getElementById("topup-cvv").value.trim();
  if (!amount || !name || card.length !== 16 || !expiry || cvv.length !== 3) {
    alert("Please fill in all card details correctly.");
    return;
  }
  topupOverlay.classList.remove("active");
  alert("$" + Number(amount).toLocaleString() + " added to your balance!");
});

// ── Route Notifications ──
const notifList = document.getElementById("notification-list");
const notifEmpty = document.getElementById("notif-empty");
const clearNotifsBtn = document.getElementById("clear-notifs");
let notifInterval = null;
let shownKeys = new Set();

function addNotif(key, dotClass, title) {
  if (shownKeys.has(key)) return;
  shownKeys.add(key);
  notifEmpty.style.display = "none";
  const time = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
  const item = document.createElement("div");
  item.className = "notification-item";
  item.innerHTML = `
    <span class="notif-dot ${dotClass}"></span>
    <div>
      <p class="notif-title">${title}</p>
      <p class="notif-time">${time}</p>
    </div>`;
  notifList.insertBefore(item, notifList.firstChild);
}

function checkNotifs(route) {
  const dayKey = getDayKey();
  const schedule = route.schedules[dayKey];
  if (!schedule || schedule.length === 0) return;
  const now = nowMins();
  const stops = route.stops;
  const stopKeys = Object.keys(schedule[0]);

  schedule.forEach((trip, ti) => {
    const departMins = parseTime(trip[stopKeys[0]]);
    const arriveMins = parseTime(trip[stopKeys[stopKeys.length - 1]]);

    if (departMins !== null && now >= departMins - 5 && now < departMins)
      addNotif(
        `about-${ti}`,
        "info",
        `Route #${route.route} departs ${stops[0]} in ${departMins - now} min`,
      );

    if (departMins !== null && now >= departMins && now < departMins + 2)
      addNotif(
        `departed-${ti}`,
        "confirm",
        `Route #${route.route} has departed from ${stops[0]}`,
      );

    stopKeys.forEach((key, si) => {
      if (si === 0 || si === stopKeys.length - 1 || !trip[key]) return;
      const t = parseTime(trip[key]);
      if (t !== null && now >= t && now < t + 2)
        addNotif(
          `stop-${ti}-${si}`,
          "info",
          `Route #${route.route} has reached ${stops[si]}`,
        );
    });

    if (arriveMins !== null && now >= arriveMins && now < arriveMins + 2)
      addNotif(
        `arrived-${ti}`,
        "confirm",
        `Route #${route.route} arrived at ${stops[stops.length - 1]}`,
      );
  });
}

function startNotifTracking(route) {
  if (notifInterval) clearInterval(notifInterval);
  shownKeys.clear();
  Array.from(notifList.querySelectorAll(".notification-item")).forEach((el) =>
    el.remove(),
  );
  notifEmpty.style.display = "block";
  checkNotifs(route);
  notifInterval = setInterval(() => checkNotifs(route), 5 * 60 * 1000);
}

clearNotifsBtn.addEventListener("click", () => {
  shownKeys.clear();
  Array.from(notifList.querySelectorAll(".notification-item")).forEach((el) =>
    el.remove(),
  );
  notifEmpty.style.display = "block";
});
