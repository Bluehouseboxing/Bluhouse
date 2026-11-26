import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MapPin, MessageCircle } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import PageHeader from "@/components/PageHeader";
import { ProgramCards } from "@/components/Pricing";
import CtaBand from "@/components/CtaBand";
import { ADDRESS_LINE, MAPS_URL, SITE, waLink } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Clases de boxeo en Engativá, Bogotá",
  description:
    "Blue House Boxing, club premium de boxeo en Engativá (Cl. 72A #74A-77, piso 4). Clases de boxeo, preparación física BETS y programa Kids. Escríbenos por WhatsApp.",
  path: "/boxeo-engativa",
});

export default function EngativaPage() {
  return (
    <>
      <PageHeader
        eyebrow="Engativá · Bogotá"
        title="Clases de boxeo en Engativá"
        intro="Si vives o trabajas en Engativá, Blue House Boxing es tu club de boxeo: entrenadores profesionales, metodología y comunidad, sin tener que cruzar la ciudad."
      />
      <section className="mx-auto grid grid-cols-1 max-w-6xl items-stretch gap-8 px-4 pb-20 pt-6 sm:px-6 md:grid-cols-2">
        <address className="reveal border-2 border-navy bg-white p-7 not-italic">
          <p className="flex items-start gap-3 text-xl text-navy">
            <MapPin className="mt-1 shrink-0 text-royal" size={22} aria-hidden /> {ADDRESS_LINE}
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
              Cómo llegar
            </a>
            <a href={waLink("Hola, quiero información sobre clases de boxeo en Engativá.")} target="_blank" rel="noopener noreferrer" className="btn btn-ghost text-navy">
              <MessageCircle size={18} aria-hidden /> {SITE.phoneDisplay}
            </a>
          </div>
        </address>
        <div className="reveal relative min-h-64 overflow-hidden border-2 border-navy">
          <Image src="/img/sede.webp" alt="Sede de Blue House Boxing en Engativá" fill sizes="(min-width:768px) 45vw, 100vw" className="object-cover" />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <h2 className="font-display mb-6 text-5xl font-black uppercase leading-none text-navy">Programas disponibles</h2>
        <ProgramCards />
        <p className="mt-8 text-body">
          Más detalle en la{" "}
          <Link className="font-bold text-navy underline decoration-royal underline-offset-4" href="/precios">
            lista de precios
          </Link>
          .
        </p>
      </section>
      <CtaBand />
    </>
  );
}
