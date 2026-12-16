import { NextResponse, type NextRequest } from "next/server";
import { apiUrl } from "@/lib/api";

// Puente del formulario hacia la API del club (FastAPI). Se hace desde el servidor para no exponer la URL de la API,
// evitar CORS y poder limitar por visitante (la API solo ve la IP de Vercel, no la de cada persona).
export const runtime = "nodejs";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>(); // en memoria: mejor esfuerzo por instancia; la API tiene su propio tope

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  return recent.length > MAX_PER_WINDOW;
}

const fail = (status: number, message: string) => NextResponse.json({ message }, { status });

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return fail(429, "Recibimos varias solicitudes seguidas. Intenta de nuevo en un rato o escríbenos por WhatsApp.");

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail(400, "Solicitud inválida.");
  }
  if (typeof body.name !== "string" || typeof body.phone !== "string") return fail(400, "Revisa tu nombre y tu celular.");
  if (body.consent !== true) return fail(422, "Necesitamos tu autorización para contactarte.");

  try {
    const res = await fetch(`${apiUrl}/public/v1/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: body.name,
        phone: body.phone,
        interest: typeof body.interest === "string" ? body.interest : "UNSURE",
        source: typeof body.source === "string" ? body.source.slice(0, 60) : "",
        consent: true,
        website: typeof body.website === "string" ? body.website : "",
      }),
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (res.ok) return NextResponse.json({ status: "received" });
    if (res.status === 422) return fail(422, "Revisa tu nombre y tu celular (10 dígitos, empieza por 3).");
    if (res.status === 429) return fail(429, "Recibimos muchas solicitudes. Escríbenos por WhatsApp.");
    return fail(502, "No pudimos registrar tus datos ahora. Escríbenos por WhatsApp.");
  } catch {
    return fail(502, "No pudimos registrar tus datos ahora. Escríbenos por WhatsApp.");
  }
}
