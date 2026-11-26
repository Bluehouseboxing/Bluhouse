import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import SectionHeading from "@/components/SectionHeading";
import VideoLoop from "@/components/VideoLoop";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { PROGRAMS, SITE, cop, waLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Boxeo para niños en Bogotá (6 a 12 años)",
  description:
    "Programa Kids de Blue House Boxing en Engativá, Bogotá: clases de boxeo para niños y niñas de 6 a 12 años. Disciplina, coordinación y confianza.",
  alternates: { canonical: "/boxeo-para-ninos" },
};

const BENEFITS = [
  { t: "Disciplina", d: "Rutina, respeto y constancia: los valores del boxeo desde pequeños." },
  { t: "Coordinación", d: "Movimiento, equilibrio y reflejos trabajados de forma progresiva." },
  { t: "Confianza", d: "Cada avance suma seguridad dentro y fuera del ring." },
];

export default function KidsPage() {
  const kids = PROGRAMS.find((p) => p.id === "kids")!;
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-32 sm:px-6 lg:grid-cols-2">
        <div className="order-2 lg:order-1">
          <SectionHeading
            as="h1"
            round="01"
            eyebrow="Kids"
            title="Boxeo para niños y niñas de 6 a 12 años"
            intro={`El programa Kids de Blue House Boxing, en Engativá, Bogotá. Desde ${cop(kids.price)}.`}
          />
          <a
            href={waLink("Hola, quiero información del programa Kids para mi hijo/a.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            <MessageCircle size={18} aria-hidden /> Preguntar por Kids
          </a>
        </div>
        <div className="reveal order-1 mx-auto w-full max-w-xs overflow-hidden rounded-3xl border border-white/10 lg:order-2">
          <VideoLoop
            src="/media/kids.mp4"
            poster="/media/kids-poster.webp"
            label="Niños entrenando boxeo en Blue House Boxing"
            className="aspect-[9/16] w-full object-cover"
          />
        </div>
      </section>

      <section className="bg-ink-2 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="font-display mb-8 text-4xl font-extrabold uppercase text-white">Lo que ganan entrenando boxeo</h2>
          <ul className="grid gap-4 md:grid-cols-3">
            {BENEFITS.map((b, i) => (
              <li key={b.t} className="reveal glass rounded-2xl p-6">
                <p className="font-display text-sm font-bold tracking-[0.2em] text-cyan">0{i + 1}</p>
                <h3 className="font-display text-3xl font-extrabold uppercase text-white">{b.t}</h3>
                <p className="mt-2 text-slate-300">{b.d}</p>
              </li>
            ))}
          </ul>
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
