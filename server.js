const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = 3000;
const USERS_FILE = path.join(__dirname, "users.json");

// Create users.json if it doesn't exist
if (!fs.existsSync(USERS_FILE)) {
  fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
}

function getUsers() {
  return JSON.parse(fs.readFileSync(USERS_FILE, "utf-8"));
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// Serve static files (your HTML, CSS, JS, images)
function serveStatic(res, filePath) {
  const extMap = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
  };
  const ext = path.extname(filePath);
  const contentType = extMap[ext] || "text/plain";

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": contentType });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  // CORS headers so your frontend can talk to the server
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // ── API: Sign Up ──
  if (req.method === "POST" && req.url === "/signup") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const { firstName, lastName, email, password, cardNumber } =
        JSON.parse(body);
      const users = getUsers();

      const exists = users.find((u) => u.email === email);
      if (exists) {
        res.writeHead(409, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Email already registered" }));
        return;
      }

      const cardExists = users.find((u) => u.cardNumber === cardNumber);
      if (cardExists) {
        res.writeHead(409, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({ error: "Bus card already linked to an account" }),
        );
        return;
      }

      users.push({
        firstName,
        lastName,
        email,
        password,
        cardNumber,
        createdAt: new Date().toISOString(),
      });
      saveUsers(users);

      res.writeHead(201, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ success: true, firstName, lastName }));
    });
    return;
  }

  // ── API: Login ──
  if (req.method === "POST" && req.url === "/login") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const { email, password } = JSON.parse(body);
      const users = getUsers();

      const user = users.find(
        (u) => u.email === email && u.password === password,
      );
      if (!user) {
        res.writeHead(401, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Invalid email or password" }));
        return;
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          success: true,
          firstName: user.firstName,
          lastName: user.lastName,
        }),
      );
    });
    return;
  }

  // ── API: Routes ──
  if (req.method === 'GET' && req.url === '/api/routes') {
    const routesFile = path.join(__dirname, 'routes.json');
    fs.readFile(routesFile, 'utf-8', (err, data) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Could not load routes' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(data);
    });
    return;
  }

  // ── Serve static files ──
  let filePath = req.url === "/" ? "/main.html" : req.url;
  serveStatic(res, path.join(__dirname, filePath));
});

server.listen(PORT, () => {
  console.log(`Jam Transport server running at http://localhost:${PORT}`);
  console.log(`Users saved to: ${USERS_FILE}`);
});