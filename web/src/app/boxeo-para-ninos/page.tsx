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
  title: "Boxeo para niños en Bogotá (6 a 12 años)",
  description:
    "Programa Kids de Blue House Boxing en Engativá, Bogotá: clases de boxeo para niños y niñas de 6 a 12 años. Disciplina, coordinación y confianza.",
  path: "/boxeo-para-ninos",
});

const BENEFITS = [
  { t: "Disciplina", d: "Rutina, respeto y constancia: los valores del boxeo desde pequeños." },
  { t: "Coordinación", d: "Movimiento, equilibrio y reflejos trabajados de forma progresiva." },
  { t: "Confianza", d: "Cada avance suma seguridad dentro y fuera del ring." },
];

export default async function KidsPage() {
  const { programs } = await getCatalog();
  const kids = programs.find((p) => p.id === "kids")!;
  return (
    <>
      <PageHeader
        eyebrow="Kids · 6 a 12 años"
        title="Boxeo para niños y niñas"
        intro={`El programa Kids de Blue House Boxing, en Engativá, Bogotá. Desde ${cop(kids.price)}.`}
      >
        <a href={waLink("Hola, quiero información del programa Kids para mi hijo/a.")} target="_blank" rel="noopener noreferrer" className="btn btn-cyan">
          <MessageCircle size={18} aria-hidden /> Preguntar por Kids
        </a>
      </PageHeader>

      <section className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 pb-24 pt-6 sm:px-6 lg:grid-cols-[1.3fr_0.7fr]">
        <div>
          <h2 className="font-display mb-6 text-5xl font-black uppercase leading-none text-navy">Lo que ganan entrenando boxeo</h2>
          <ul className="border-t-2 border-navy">
            {BENEFITS.map((b) => (
              <li key={b.t} className="reveal grid grid-cols-1 items-baseline gap-2 border-b-2 border-navy py-6 md:grid-cols-[0.8fr_1fr] md:gap-8">
                <h3 className="font-display text-5xl font-black uppercase leading-none text-navy">{b.t}</h3>
                <p className="text-lg text-body">{b.d}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="reveal relative mx-auto w-full max-w-xs">
          <div aria-hidden className="absolute -bottom-4 -right-4 h-full w-full bg-royal" />
          <div className="relative overflow-hidden border-2 border-navy">
            <VideoLoop
              src="/media/kids.mp4"
              poster="/media/kids-poster.webp"
              label="Niños entrenando boxeo en Blue House Boxing"
              className="aspect-[9/16] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <CtaBand
        title="Que empiece su primer round"
        text="Escríbenos y te contamos horarios y cupos del programa Kids."
        message="Hola, quiero información del programa Kids para mi hijo/a."
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Service",
          name: "Boxeo para niños — Programa Kids",
          serviceType: "Clases de boxeo para niños",
          audience: { "@type": "PeopleAudience", suggestedMinAge: 6, suggestedMaxAge: 12 },
          provider: { "@id": `${SITE.url}/#gym` },
          areaServed: "Engativá, Bogotá",
          offers: { "@type": "Offer", price: kids.price, priceCurrency: "COP" },
        }}
      />
    </>
  );
}
