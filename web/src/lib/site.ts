// Fuente única de verdad del sitio público. Los datos salen de:
//  - la lista de precios oficial del club (jpeg del 20/11/2026)
//  - el texto de marca que entregó el cliente
//  - la config del ERP (dirección, Instagram)
// Fase 2: reemplazar PROGRAMS/PACKS por una lectura de la API (Railway) con revalidación ISR.

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) return `https://${vercelProd}`;
  // Evita publicar canonical/sitemap/JSON-LD apuntando a localhost.
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("Falta NEXT_PUBLIC_SITE_URL: defínela en Vercel (Project Settings → Environment Variables).");
  }
  return "http://localhost:3000";
}

export const SITE = {
  name: "Blue House Boxing",
  shortName: "Blue House",
  url: resolveSiteUrl(),
  tagline: "El poder de cambiar vidas.",
  foundingDate: "2023-08-28",
  whatsapp: "573058166733",
  phoneDisplay: "305 816 6733",
  instagram: "bluehouse.boxing",
  address: {
    street: "Cl. 72A #74A-77, Piso 4",
    neighborhood: "Engativá",
    city: "Bogotá",
    region: "Bogotá D.C.",
    country: "CO",
  },
} as const;

export const ADDRESS_LINE = `${SITE.address.street}, ${SITE.address.neighborhood}, ${SITE.address.city}`;
export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Blue House Boxing ${SITE.address.street} ${SITE.address.neighborhood} ${SITE.address.city}`,
)}`;
export const INSTAGRAM_URL = `https://instagram.com/${SITE.instagram}`;

export function waLink(message?: string) {
  const base = `https://wa.me/${SITE.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const cop = (n: number) => `$${n.toLocaleString("es-CO")}`;

export type Goal = "boxeo" | "fuerza" | "ambos" | "kids";

export interface Program {
  id: string;
  name: string;
  focus: string;
  price: number;
  goal: Goal;
  blurb: string;
  highlight?: boolean;
}

export const PROGRAMS: Program[] = [
  {
    id: "emerald-full",
    name: "Emerald Full",
    focus: "Boxeo y preparación física",
    price: 389000,
    goal: "ambos",
    blurb: "La experiencia completa del club: técnica de boxeo y preparación física en un solo programa.",
    highlight: true,
  },
  {
    id: "golden-gloves",
    name: "Golden Gloves",
    focus: "Boxeo",
    price: 299000,
    goal: "boxeo",
    blurb: "Aprende y perfecciona el boxeo con entrenadores profesionales.",
  },
  {
    id: "golden-gloves-am",
    name: "Golden Gloves AM",
    focus: "Boxeo",
    price: 252000,
    goal: "boxeo",
    blurb: "El programa de boxeo Golden Gloves en la franja AM, a un precio más accesible.",
  },
  {
    id: "bets",
    name: "BETS",
    focus: "Preparación física",
    price: 252000,
    goal: "fuerza",
    blurb: "Blue Elite Training System: entrenamiento organizado, dirigido e inteligente para ganar fuerza y resistencia.",
  },
  {
    id: "kids",
    name: "Kids",
    focus: "Niños y niñas de 6 a 12 años",
    price: 60000,
    goal: "kids",
    blurb: "Boxeo para los más pequeños: disciplina, coordinación y confianza en un entorno seguro.",
  },
];

export interface Pack {
  sessions: number;
  price: number;
}

export const PACKS: Pack[] = [
  { sessions: 1, price: 41000 },
  { sessions: 4, price: 134000 },
  { sessions: 8, price: 235000 },
  { sessions: 12, price: 280000 },
];

export const PHILOSOPHY = [
  { title: "Disciplina", text: "La constancia es lo que separa a quien lo intenta de quien lo logra." },
  { title: "Trabajo inteligente", text: "Metodología, progresión y propósito en cada sesión; no solo sudor." },
  { title: "Resultados", text: "Entrenamos para que tu progreso se vea y se sienta." },
  { title: "Comunidad", text: "Un grupo que te empuja, te acompaña y celebra cada avance." },
  { title: "Exclusividad", text: "Una experiencia cuidada al detalle. No somos un gimnasio más." },
] as const;

export const TEAM = [
  { name: "Julián García", role: "Fundador · Entrenador profesional", note: "Cofundador del club y del programa BETS." },
  { name: "Henry Acero", role: "Fundador", note: "Cofundador de Blue House Boxing." },
  { name: "Alejandro Mosquera", role: "Entrenador profesional", note: "Cocreador del programa BETS." },
] as const;

export function buildFaq(programs: Program[] = PROGRAMS, packs: Pack[] = PACKS) {
  const prog = (id: string) => programs.find((p) => p.id === id)!;
  return [
  {
    q: "¿Dónde queda Blue House Boxing?",
    a: `Estamos en ${ADDRESS_LINE}. Es un cuarto piso: sube y pregunta por Blue House.`,
  },
  {
    q: "¿Cuánto cuestan las clases de boxeo?",
    a: `Puedes entrenar desde ${cop(Math.min(...packs.map((x) => x.price)))} por 1 entrenamiento. Los programas van desde ${cop(
      prog("kids").price,
    )} (Kids) y ${cop(prog("bets").price)} (BETS y Golden Gloves AM) hasta ${cop(prog("emerald-full").price)} (Emerald Full).`,
  },
  {
    q: "¿Qué diferencia hay entre Golden Gloves, Emerald Full y BETS?",
    a: "Golden Gloves es boxeo. BETS es preparación física. Emerald Full combina ambos: boxeo y preparación física en un solo programa.",
  },
  {
    q: "¿Qué es BETS?",
    a: "BETS (Blue Elite Training System) nació en 2025, desarrollado por los entrenadores profesionales Julián García y Alejandro Mosquera. Es una metodología organizada, dirigida e inteligente, enfocada en tu progreso individual.",
  },
  {
    q: "¿Hay clases para niños?",
    a: "Sí. El programa Kids es para niños y niñas de 6 a 12 años.",
  },
  {
    q: "¿Necesito experiencia previa?",
    a: "Escríbenos por WhatsApp, cuéntanos tu objetivo y tu nivel, y te orientamos al programa adecuado para empezar.",
  },
  {
    q: "¿Cómo me inscribo o agendo una clase?",
    a: `Escríbenos por WhatsApp al ${SITE.phoneDisplay}. Te confirmamos horarios y cupos disponibles.`,
  },
  ] as const;
}

export const FAQ = buildFaq();
