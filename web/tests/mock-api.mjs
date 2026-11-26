// API de mentira del club para los tests e2e: mismas rutas y formas que /public/v1 del backend.
// Los horarios se calculan relativos a "ahora" para que la prueba no caduque.
import http from "node:http";

const PORT = Number(process.env.MOCK_API_PORT ?? 3199);
const leads = [];

const plans = [
  ["Emerald Full · Boxeo y preparación física", 389000, null],
  ["Golden Gloves · Boxeo", 299000, null],
  ["Golden Gloves AM · Boxeo", 252000, null],
  ["BETS · Preparación física", 252000, null],
  ["Kids · 6 a 12 años", 60000, null],
  ["1 entrenamiento", 41000, 1],
  ["4 entrenamientos", 134000, 4],
  ["8 entrenamientos", 235000, 8],
  ["12 entrenamientos", 280000, 12],
].map(([name, price_cop, classes_included]) => ({ name, price_cop, duration_days: 30, classes_included }));

function schedule() {
  const out = [];
  const base = new Date();
  const slots = [
    [1, 6, "BOX", "Boxeo Fundamentos", 7],
    [1, 18, "BETS", "BETS · Resistencia", 0],
    [2, 9, "BOX_KIDS", "Box Kids", 10],
  ];
  for (const [days, hour, program, title, left] of slots) {
    const start = new Date(base.getTime() + days * 24 * 3600 * 1000);
    start.setUTCHours(hour + 5, 0, 0, 0); // instante real: hora de Bogotá = UTC-5
    const bogota = (d) => new Date(d.getTime() - 5 * 3600_000).toISOString().replace(/\.\d{3}Z$/, "-05:00"); // reloj de pared + offset
    out.push({
      title, program,
      starts_at: bogota(start),
      ends_at: bogota(new Date(start.getTime() + 3600_000)),
      spots_left: left, available: left > 0,
    });
  }
  return out;
}

http
  .createServer((req, res) => {
    const json = (status, body) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(body));
    };
    if (req.method === "GET" && req.url.startsWith("/public/v1/plans")) return json(200, plans);
    if (req.method === "GET" && req.url.startsWith("/public/v1/schedule")) return json(200, schedule());
    if (req.method === "GET" && req.url === "/__leads") return json(200, leads);
    if (req.method === "POST" && req.url === "/public/v1/leads") {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => {
        const body = JSON.parse(raw || "{}");
        if (!body.consent) return json(422, { detail: "Consent is required" });
        if (!/^\+?57?\s?3|^3/.test(String(body.phone).replace(/\D/g, "").replace(/^/, "")) && !/3\d{9}$/.test(String(body.phone).replace(/\D/g, ""))) return json(422, { detail: "Invalid phone" });
        if (!body.website) leads.push(body);
        json(200, { status: "received" });
      });
      return;
    }
    json(404, { detail: "Not found" });
  })
  .listen(PORT, () => console.log(`mock api on ${PORT}`));
