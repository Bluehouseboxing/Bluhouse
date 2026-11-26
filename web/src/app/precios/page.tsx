import type { Metadata } from "next";
import SectionHeading from "@/components/SectionHeading";
import { PackTable, ProgramCards } from "@/components/Pricing";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import Link from "next/link";
import { PACKS, PROGRAMS, SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Precios de clases de boxeo en Bogotá",
  description:
    "Lista de precios de Blue House Boxing en Engativá: programas Emerald Full, Golden Gloves, BETS y Kids, y entrenamientos sueltos desde $41.000.",
  alternates: { canonical: "/precios" },
};

export default function PreciosPage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-32 sm:px-6">
        <SectionHeading
          as="h1"
          round="01"
          eyebrow="Lista de precios"
          title="Precios claros, sin letra pequeña"
          intro="Programas de boxeo y preparación física, y entrenamientos sueltos para ir a tu ritmo. Valores en pesos colombianos."
        />
        <h2 className="font-display mb-5 text-3xl font-extrabold uppercase text-white">Programas</h2>
        <ProgramCards />

        <h2 className="font-display mb-5 mt-16 text-3xl font-extrabold uppercase text-white">Entrenamientos</h2>
        <PackTable />
        <p className="mt-6 text-sm text-slate-400">
          ¿No sabes cuál elegir? Haz el{" "}
          <Link className="text-white underline decoration-cyan underline-offset-4" href="/#encuentra-tu-programa">
            test de 3 preguntas
          </Link>{" "}
          o escríbenos por WhatsApp.
        </p>
      </section>
      <CtaBand />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Precios Blue House Boxing",
          itemListElement: [
            ...PROGRAMS.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Offer",
                name: `${p.name} — ${p.focus}`,
                price: p.price,
                priceCurrency: "COP",
                seller: { "@id": `${SITE.url}/#gym` },
              },
            })),
            ...PACKS.map((pk, i) => ({
              "@type": "ListItem",
              position: PROGRAMS.length + i + 1,
              item: {
                "@type": "Offer",
                name: `${pk.sessions} ${pk.sessions === 1 ? "entrenamiento" : "entrenamientos"}`,
                price: pk.price,
                priceCurrency: "COP",
                seller: { "@id": `${SITE.url}/#gym` },
              },
            })),
          ],
        }}
      />
    </>
  );
}
