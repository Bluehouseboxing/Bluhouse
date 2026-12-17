// Fuente única de verdad del sitio público. Los datos salen de:
//  - la lista de precios oficial del club (jpeg del 20/11/2026)
//  - el texto de marca que entregó el cliente
//  - la config del ERP (dirección, Instagram)
//  - el contenido que el club envió por WhatsApp el 4/12/2026 (programas, BETS, horarios, historia, tienda),
//    traído del repo `bluehouse` (web/lib/content.ts): ver el bloque "Contenido del club" al final.
// Fase 2: reemplazar PROGRAMS/PACKS por una lectura de la API (Railway) con revalidación ISR.

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProd) return `https://${vercelProd}`;
  // Netlify: URL es la del sitio publicado (el dominio propio cuando exista); en previews, la del deploy.
  if (process.env.NETLIFY) {
    const netlify = process.env.CONTEXT === "production" ? process.env.URL : process.env.DEPLOY_PRIME_URL ?? process.env.URL;
    if (netlify) return netlify.replace(/\/$/, "");
  }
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

// Grupos de aforo limitado y duración de cada sesión (dato del club).
export const AFORO = { boxeo: 16, bets: 10, minutos: 60 } as const;

export const ADDRESS_LINE = `${SITE.address.street}, ${SITE.address.neighborhood}, ${SITE.address.city}`;
export const MAPS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `Blue House Boxing ${SITE.address.street} ${SITE.address.neighborhood} ${SITE.address.city}`,
)}`;
export const INSTAGRAM_URL = `https://instagram.com/${SITE.instagram}`;

export const FACEBOOK_URL = "https://www.facebook.com/p/Blue-House-Boxing-61551816871937/";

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

export const PHILOSOPHY_INTRO =
  "Creemos en la disciplina, el trabajo inteligente y los resultados. Nos mueven la pasión por el deporte, el sentido de comunidad y la exclusividad de ofrecer una experiencia diferente.";

export const PHILOSOPHY = [
  { title: "Disciplina", text: "La constancia es lo que separa a quien lo intenta de quien lo logra." },
  { title: "Trabajo inteligente", text: "Metodología, progresión y propósito en cada sesión; no solo sudor." },
  { title: "Resultados", text: "Entrenamos para que tu progreso se vea y se sienta." },
  { title: "Pasión", text: "Nos mueve la pasión por el deporte: se nota en cada clase y en cada entrenador." },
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
    q: "¿Cuánto dura una clase y cuántas personas hay?",
    a: `Cada sesión dura ${AFORO.minutos} minutos, con metodología semipersonalizada y grupos de aforo limitado: ${AFORO.boxeo} personas en el salón de boxeo y ${AFORO.bets} en el salón de BETS.`,
  },
  {
    q: "¿Hay clases para niños?",
    a: "Sí. El programa Kids es para niños y niñas de 6 a 12 años.",
  },
  {
    q: "¿Tienen equipo de competencia?",
    a: "Sí. El equipo de competencia forma y protege boxeadores de alto rendimiento en las ramas amateur y profesional. Entrena de lunes a viernes a las 6:00 p. m.",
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

// ---------------------------------------------------------------------------
// Contenido del club tal como lo entregó Blue House Boxing (WhatsApp, 4 dic 2026).
// Los clips viven en /public/media como <nombre>.mp4 + <nombre>-poster.webp (recortes mudos de 8 a 10 s, 576x1024).
// ---------------------------------------------------------------------------

export const clip = (name: string) => ({ src: `/media/${name}.mp4`, poster: `/media/${name}-poster.webp` });

export const GOLDEN_GLOVES = {
  name: "Golden Gloves",
  kicker: "Boxeo",
  summary:
    "Nuestro programa Golden Gloves está enfocado en el desarrollo técnico y táctico del boxeo, desde niveles iniciales hasta preparación competitiva. Todo acompañado por entrenadores altamente capacitados, que guían tu proceso de acuerdo con tu nivel y objetivos.",
  bullets: [
    "Resistencia y condición física",
    "Coordinación",
    "Velocidad y reacción",
    "Flexibilidad y movilidad",
    "Técnica y táctica",
    "Control corporal y desplazamientos",
  ],
  video: "golden-gloves",
  videoLabel: "Trabajo de manoplas con entrenador en el ring",
  schedule: [
    "Lunes a viernes · 6:00, 7:00 y 8:00 a. m.",
    "Lunes a viernes · 4:50 y 7:30 p. m.",
    "Sábados y domingos · 7:20 y 8:30 a. m.",
    "Festivos · 8:30 a. m.",
  ],
} as const;

export const COMPETITION = {
  name: "Equipo de competencia",
  kicker: "Alto rendimiento",
  summary: "Formación y protección a boxeadores de alto rendimiento en las ramas amateur y profesional.",
  video: "competencia",
  videoLabel: "Entrenamiento de reacción del equipo de competencia",
  schedule: ["Lunes a viernes · 6:00 p. m."],
} as const;

// Kids: texto y horario del club. La edad (6 a 12) sigue la lista de precios; ver docs/ROADMAP.md.
export const KIDS_CLUB = {
  summary:
    "Un espacio especialmente diseñado para los más pequeños. Buscamos desarrollar disciplina, coordinación, condición física y habilidades básicas del boxeo en un entorno seguro, dinámico y divertido.",
  schedule: ["Sábados y domingos · 10:00 a. m."],
} as const;

export const BETS_SYSTEM = {
  name: "BETS",
  full: "Blue Elite Training System",
  summary:
    "Un sistema de acondicionamiento físico funcional desarrollado para trabajar diferentes capacidades físicas mediante sesiones estructuradas, progresivas y adaptadas a cada nivel.",
  note: "Cada formato cuenta con progresiones y regresiones, permitiendo adaptar la intensidad y dificultad de los ejercicios según las capacidades y experiencia de cada persona.",
  formats: [
    {
      name: "Force",
      focus: "Fuerza y potencia",
      text: "Entrenamiento enfocado en el desarrollo de la fuerza, la estabilidad y la capacidad de producir potencia.",
      video: "bets-force",
      videoLabel: "Sesión Force con mancuernas",
    },
    {
      name: "Titan",
      focus: "Velocidad + fuerza + resistencia",
      text: "Un formato de alta exigencia que combina diferentes capacidades físicas para mejorar el rendimiento integral.",
      video: "bets-titan",
      videoLabel: "Sesión Titan de trabajo en piso",
    },
    {
      name: "Fusion",
      focus: "Coordinación + control corporal + equilibrio",
      text: "Entrenamiento orientado al dominio del movimiento, la coordinación y el control del cuerpo.",
      video: "bets-fusion",
      videoLabel: "Sesión Fusion con balón medicinal",
    },
  ],
  schedule: ["Lunes a viernes · 6:00, 7:00 y 8:00 a. m.", "Lunes a viernes · 5:00, 6:10 y 7:30 p. m."],
} as const;

// Cuadrícula semanal: columnas por día, una fila por salón. `tag` marca horarios con programa propio.
export type Slot = { t: string; m: "a. m." | "p. m."; tag?: string };
export interface ScheduleRow {
  id: string;
  title: string;
  note: string;
  cells: Slot[][]; // una lista de horas por cada día de WEEKLY_SCHEDULE.days
}
const am = (t: string, tag?: string): Slot => ({ t, m: "a. m.", tag });
const pm = (t: string, tag?: string): Slot => ({ t, m: "p. m.", tag });

export const WEEKLY_SCHEDULE: { days: string[]; rows: ScheduleRow[] } = {
  days: ["Lunes a viernes", "Sábados y domingos", "Festivos"],
  rows: [
    {
      id: "boxeo",
      title: "Boxeo",
      note: `Aforo ${AFORO.boxeo} personas`,
      cells: [
        [am("6:00"), am("7:00"), am("8:00"), pm("4:50"), pm("6:00", "Equipo de competencia"), pm("7:30")],
        [am("7:20"), am("8:30"), am("10:00", "Kids")],
        [am("8:30")],
      ],
    },
    {
      id: "bets",
      title: "BETS",
      note: `Aforo ${AFORO.bets} personas`,
      cells: [[am("6:00"), am("7:00"), am("8:00"), pm("5:00"), pm("6:10"), pm("7:30")], [], []],
    },
  ],
};

export const OPENING_HOURS = [
  "Lunes a viernes · 6:00 a. m. a 8:30 p. m.",
  "Sábados y domingos · 7:20 a 11:00 a. m.",
  "Festivos · 8:30 a. m.",
];

export const HISTORY = [
  "Blue House Boxing abrió sus puertas el 28 de agosto de 2023, fundado por Julián García y Henry Acero, con una visión clara: transformar la manera de entrenar en Bogotá, rompiendo los esquemas tradicionales y ofreciendo una experiencia de entrenamiento premium, caracterizada por la calidad, la atención personalizada y la excelencia en cada detalle.",
  "En 2025, como parte de nuestra evolución, nació BETS (Blue Elite Training System), un programa desarrollado por los entrenadores profesionales Julián García y Alejandro Mosquera. Su propósito es llevar el entrenamiento a otro nivel mediante una metodología organizada, dirigida e inteligente, enfocada en el progreso individual y la obtención de resultados.",
];

export const DIFFERENTIAL =
  "Entrenar va mucho más allá de levantar pesas o lanzar golpes. Creamos un entorno donde cada persona encuentra dirección, acompañamiento, motivación y una metodología que le permite evolucionar.";

// Tienda. Solo el uniforme tiene precio confirmado; el resto se pregunta por WhatsApp.
export type ProductCategory = "Implementos de boxeo" | "Bebidas";
export interface Product {
  name: string;
  category: ProductCategory;
  price?: number;
}
export const PRODUCTS: Product[] = [
  { name: "Guantes de 8, 10, 12, 14 y 16 oz", category: "Implementos de boxeo" },
  { name: "Guantes para niños de 6, 8 y 10 oz", category: "Implementos de boxeo" },
  { name: "Protectores bucales", category: "Implementos de boxeo" },
  { name: "Vendas de 3, 4 y 5 m", category: "Implementos de boxeo" },
  { name: "Casco con protección de pómulos", category: "Implementos de boxeo" },
  { name: "Casco con barra", category: "Implementos de boxeo" },
  { name: "Uniforme Blue House Boxing", category: "Implementos de boxeo", price: 250000 },
  { name: "Botas de boxeo", category: "Implementos de boxeo" },
  { name: "Bolsas, sacos y tulas", category: "Implementos de boxeo" },
  { name: "Protector inguinal de hombre y de mujer", category: "Implementos de boxeo" },
  { name: "Maletas de boxeo", category: "Implementos de boxeo" },
  { name: "Agua 300 ml", category: "Bebidas" },
  { name: "Agua 600 ml", category: "Bebidas" },
  { name: "Gatorade", category: "Bebidas" },
];

// "¿Cómo supiste de nosotros?": las mismas opciones del papel que llenan en el club.
export const LEAD_SOURCES = ["Google", "Instagram", "TikTok", "Pasé por el frente", "Referido", "Otro"] as const;
