import type { Metadata } from "next";
import Link from "next/link";
import { pageMeta } from "@/lib/seo";
import PageHeader from "@/components/PageHeader";
import { PackTable, ProgramCards } from "@/components/Pricing";
import CtaBand from "@/components/CtaBand";

export const metadata: Metadata = pageMeta({
  title: "Precios de clases de boxeo en Bogotá",
  description:
    "Lista de precios de Blue House Boxing en Engativá: programas Emerald Full, Golden Gloves, BETS y Kids, y entrenamientos sueltos desde $41.000.",
  path: "/precios",
});

export default function PreciosPage() {
  return (
    <>
      <PageHeader
        eyebrow="Lista de precios"
        title="Precios claros, sin letra pequeña"
        intro="Programas de boxeo y preparación física, y entrenamientos sueltos para ir a tu ritmo. Valores en pesos colombianos."
      />
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6">
        <h2 className="font-display mb-6 text-5xl font-black uppercase leading-none text-navy">Programas</h2>
        <ProgramCards />

        <h2 className="font-display mb-6 mt-20 text-5xl font-black uppercase leading-none text-navy">Entrenamientos</h2>
        <PackTable />
        <p className="mt-8 text-body">
          ¿No sabes cuál elegir? Haz el{" "}
          <Link className="font-bold text-navy underline decoration-royal underline-offset-4" href="/#encuentra-tu-programa">
            test de 3 preguntas
          </Link>{" "}
          o escríbenos por WhatsApp.
        </p>
      </section>
      <CtaBand />
    </>
  );
}
