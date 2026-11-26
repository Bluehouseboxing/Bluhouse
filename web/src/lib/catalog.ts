import { PACKS, PROGRAMS, type Pack, type Program } from "./site";
import { fetchPublic, type PublicPlan } from "./api";

export interface Catalog {
  programs: Program[];
  packs: Pack[];
  /** true si los precios salieron de la API (la misma fuente que el ERP); false = valores estáticos de respaldo. */
  live: boolean;
}

const baseName = (apiName: string) => apiName.split(" · ")[0].trim().toLowerCase();

/**
 * Precios del club: la API (lo que el dueño edita en el ERP) manda; lib/site.ts es el respaldo si la API cae.
 * Solo se sobrescribe el PRECIO: textos, orden y enfoque son contenido editorial del sitio.
 */
export async function getCatalog(): Promise<Catalog> {
  const plans = await fetchPublic<PublicPlan[]>("/plans", 300);
  if (!plans?.length) return { programs: PROGRAMS, packs: PACKS, live: false };

  const byName = new Map(plans.map((p) => [baseName(p.name), p]));
  const programs = PROGRAMS.map((p) => {
    const plan = byName.get(p.name.toLowerCase());
    return plan && plan.price_cop > 0 ? { ...p, price: plan.price_cop } : p;
  });
  const packs = PACKS.map((pk) => {
    const plan = plans.find((p) => p.classes_included === pk.sessions);
    return plan && plan.price_cop > 0 ? { ...pk, price: plan.price_cop } : pk;
  });
  return { programs, packs, live: true };
}
