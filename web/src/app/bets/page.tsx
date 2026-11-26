import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import SectionHeading from "@/components/SectionHeading";
import VideoLoop from "@/components/VideoLoop";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { PROGRAMS, SITE, cop, waLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "BETS: preparación física en Engativá, Bogotá",
  description:
    "BETS (Blue Elite Training System): entrenamiento de preparación física organizado, dirigido e inteligente, creado por Julián García y Alejandro Mosquera en Blue House Boxing, Bogotá.",
  alternates: { canonical: "/bets" },
};

const PILLARS = [
  { t: "Organizado", d: "Cada sesión tiene estructura y progresión. Sabes qué haces hoy y por qué." },
  { t: "Dirigido", d: "Entrenadores profesionales te guían durante todo el entrenamiento." },
  { t: "Inteligente", d: "Metodología enfocada en tu progreso individual y en resultados." },
];

export default function BetsPage() {
  const bets = PROGRAMS.find((p) => p.id === "bets")!;
  const emerald = PROGRAMS.find((p) => p.id === "emerald-full")!;
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-32 sm:px-6 lg:grid-cols-2">
        <div>
          <SectionHeading
            as="h1"
            round="01"
            eyebrow="BETS"
            title={
              <>
                Blue Elite <span className="text-cyan">Training System</span>
              </>
            }
            intro="Nació en 2025 como parte de la evolución del club. Un programa de preparación física desarrollado por los entrenadores profesionales Julián García y Alejandro Mosquera."
          />
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href={waLink(`Hola, quiero información sobre el programa BETS (${cop(bets.price)}).`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <MessageCircle size={18} aria-hidden /> Quiero entrenar BETS
            </a>
          </div>
        </div>
        <div className="reveal overflow-hidden rounded-3xl border border-white/10">
          <VideoLoop
            src="/media/clase.mp4"
            poster="/media/clase-poster.webp"
            label="Entrenamiento de preparación física en Blue House Boxing"
            className="aspect-video w-full object-cover"
          />
        </div>
      </section>

      <section className="bg-ink-2 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <ul className="grid gap-4 md:grid-cols-3">
            {PILLARS.map((p, i) => (
              <li key={p.t} className="reveal glass rounded-2xl p-6">
                <p className="font-display text-sm font-bold tracking-[0.2em] text-cyan">0{i + 1}</p>
                <h2 className="font-display text-3xl font-extrabold uppercase text-white">{p.t}</h2>
                <p className="mt-2 text-slate-300">{p.d}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-4xl font-extrabold uppercase text-white">¿BETS o Emerald Full?</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="glass rounded-2xl p-6">
            <h3 className="font-display text-2xl font-extrabold uppercase text-white">BETS · {cop(bets.price)}</h3>
            <p className="mt-2 text-slate-300">Si tu foco es la preparación física: fuerza, resistencia y condición con método.</p>
          </div>
          <div className="glass rounded-2xl p-6 ring-1 ring-cyan/50">
            <h3 className="font-display text-2xl font-extrabold uppercase text-white">Emerald Full · {cop(emerald.price)}</h3>
            <p className="mt-2 text-slate-300">Si quieres boxeo y preparación física juntos, en un solo programa.</p>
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
