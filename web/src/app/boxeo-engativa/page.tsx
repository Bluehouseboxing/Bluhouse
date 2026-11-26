import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MapPin, MessageCircle } from "lucide-react";
import SectionHeading from "@/components/SectionHeading";
import { ProgramCards } from "@/components/Pricing";
import Faq from "@/components/Faq";
import CtaBand from "@/components/CtaBand";
import { ADDRESS_LINE, MAPS_URL, SITE, waLink } from "@/lib/site";

export const metadata: Metadata = {
  title: "Clases de boxeo en Engativá, Bogotá",
  description:
    "Blue House Boxing, club premium de boxeo en Engativá (Cl. 72A #74A-77, piso 4). Clases de boxeo, preparación física BETS y programa Kids. Escríbenos por WhatsApp.",
  alternates: { canonical: "/boxeo-engativa" },
};

export default function EngativaPage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-32 sm:px-6">
        <SectionHeading
          as="h1"
          round="01"
          eyebrow="Engativá · Bogotá"
          title="Clases de boxeo en Engativá"
          intro="Si vives o trabajas en Engativá, Blue House Boxing es tu club de boxeo: entrenadores profesionales, metodología y comunidad, sin tener que cruzar la ciudad."
        />
        <div className="grid items-stretch gap-6 md:grid-cols-2">
          <address className="reveal glass rounded-2xl p-6 not-italic">
            <p className="flex items-start gap-3 text-lg text-white">
              <MapPin className="mt-1 shrink-0 text-cyan" size={20} aria-hidden /> {ADDRESS_LINE}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                Cómo llegar
              </a>
              <a href={waLink("Hola, quiero información sobre clases de boxeo en Engativá.")} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                <MessageCircle size={18} aria-hidden /> {SITE.phoneDisplay}
              </a>
            </div>
          </address>
          <div className="reveal relative min-h-60 overflow-hidden rounded-2xl border border-white/10">
            <Image src="/img/sede.webp" alt="Sede de Blue House Boxing en Engativá" fill sizes="(min-width:768px) 45vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="bg-ink-2 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="font-display mb-8 text-4xl font-extrabold uppercase text-white">Programas disponibles</h2>
          <ProgramCards />
          <p className="mt-6 text-sm text-slate-400">
            Más detalle en la <Link className="text-white underline decoration-cyan underline-offset-4" href="/precios">lista de precios</Link>.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h2 className="font-display mb-8 text-4xl font-extrabold uppercase text-white">Preguntas frecuentes</h2>
        <Faq />
      </section>
      <CtaBand />
    </>
  );
}
