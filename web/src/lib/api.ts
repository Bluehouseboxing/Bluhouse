// Cliente de la API pública del club (FastAPI en Railway). SOLO se usa desde el servidor: así la URL de la API no
// se expone al navegador y las páginas se regeneran con ISR (revalidate) en vez de pedir datos en cada visita.
// Si la API no responde, el sitio sigue funcionando con los valores estáticos de lib/site.ts.

const API_URL = (process.env.API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export interface PublicPlan {
  name: string;
  price_cop: number;
  duration_days: number;
  classes_included: number | null;
}

export interface PublicClass {
  title: string;
  program: "BOX" | "BETS" | "BOX_KIDS";
  starts_at: string; // ISO con offset -05:00
  ends_at: string;
  spots_left: number; // acotado a 10
  available: boolean;
}

export async function fetchPublic<T>(path: string, revalidateSeconds: number): Promise<T | null> {
  try {
    const res = await fetch(`${API_URL}/public/v1${path}`, {
      next: { revalidate: revalidateSeconds },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null; // API caída o lenta: se usa el contenido estático
  }
}

export const apiUrl = API_URL;
