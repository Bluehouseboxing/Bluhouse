import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import PageHeader from "@/components/PageHeader";
import VideoLoop from "@/components/VideoLoop";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { SITE, cop, waLink } from "@/lib/site";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = pageMeta({
  title: "BETS: preparación física en Engativá, Bogotá",
  description:
    "BETS (Blue Elite Training System): preparación física organizada, dirigida e inteligente, creada por Julián García y Alejandro Mosquera en Blue House Boxing, Bogotá.",
  path: "/bets",
});

const PILLARS = [
  { t: "Organizado", d: "Cada sesión tiene estructura y progresión. Sabes qué haces hoy y por qué." },
  { t: "Dirigido", d: "Entrenadores profesionales te guían durante todo el entrenamiento." },
  { t: "Inteligente", d: "Metodología enfocada en tu progreso individual y en resultados." },
];

export default async function BetsPage() {
  const { programs } = await getCatalog();
  const bets = programs.find((p) => p.id === "bets")!;
  const emerald = programs.find((p) => p.id === "emerald-full")!;
  return (
    <>
      <PageHeader
        eyebrow="BETS · Desde 2025"
        title={
          <>
            Blue Elite <span className="text-cyan">Training System</span>
          </>
        }
        intro="Nació como parte de la evolución del club. Un programa de preparación física desarrollado por los entrenadores profesionales Julián García y Alejandro Mosquera."
      >
        <a href={waLink(`Hola, quiero información sobre el programa BETS (${cop(bets.price)}).`)} target="_blank" rel="noopener noreferrer" className="btn btn-cyan">
          <MessageCircle size={18} aria-hidden /> Quiero entrenar BETS
        </a>
      </PageHeader>

      <section className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 pb-20 pt-6 sm:px-6 lg:grid-cols-[0.7fr_1.3fr]">
        <div className="reveal relative mx-auto w-full max-w-xs">
          <div aria-hidden className="absolute -bottom-4 -right-4 h-full w-full bg-cyan" />
          <div className="relative overflow-hidden border-2 border-navy">
            <VideoLoop
              src="/media/clase.mp4"
              poster="/media/clase-poster.webp"
              label="Entrenamiento de preparación física en Blue House Boxing"
              className="aspect-[9/16] w-full object-cover [filter:grayscale(1)_contrast(1.1)]"
            />
            <div aria-hidden className="absolute inset-0 bg-royal mix-blend-multiply" />
          </div>
        </div>
        <ul className="border-t-2 border-navy">
          {PILLARS.map((p) => (
            <li key={p.t} className="reveal grid grid-cols-1 items-baseline gap-2 border-b-2 border-navy py-6 md:grid-cols-[0.8fr_1fr] md:gap-8">
              <h2 className="font-display text-6xl font-black uppercase leading-none text-navy">{p.t}</h2>
              <p className="text-lg text-body">{p.d}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
        <h2 className="font-display text-5xl font-black uppercase leading-none text-navy">¿BETS o Emerald Full?</h2>
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="border-2 border-navy bg-white p-6">
            <h3 className="font-display text-4xl font-black uppercase leading-none text-navy">BETS · {cop(bets.price)}</h3>
            <p className="mt-3 text-body">Si tu foco es la preparación física: fuerza, resistencia y condición con método.</p>
          </div>
          <div className="on-dark border-2 border-navy bg-navy p-6 text-white shadow-[8px_8px_0_0_var(--color-cyan)]">
            <h3 className="font-display text-4xl font-black uppercase leading-none">Emerald Full · {cop(emerald.price)}</h3>
            <p className="mt-3 text-blue-100">Si quieres boxeo y preparación física juntos, en un solo programa.</p>
          </div>
        </div>
      </section>

      <CtaBand message="Hola, quiero información sobre BETS en Blue House Boxing." />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: "BETS — Blue Elite Training System",
          serviceType: "Preparación física",
          provider: { "@id": `${SITE.url}/#gym` },
          areaServed: "Engativá, Bogotá",
          offers: { "@type": "Offer", price: bets.price, priceCurrency: "COP" },
        }}
      />
    </>
  );
}
