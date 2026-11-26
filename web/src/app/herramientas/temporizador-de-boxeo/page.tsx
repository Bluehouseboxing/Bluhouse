import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import RoundTimer from "@/components/RoundTimer";
import PageHeader from "@/components/PageHeader";
import CtaBand from "@/components/CtaBand";
import JsonLd from "@/components/JsonLd";
import { SITE } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Temporizador de boxeo online (rounds y descanso)",
  description:
    "Temporizador de rounds de boxeo gratis: configura rounds, duración y descanso, con campana y aviso de 10 segundos. Por Blue House Boxing, Bogotá.",
  path: "/herramientas/temporizador-de-boxeo",
});

export default function TimerPage() {
  return (
    <>
      <PageHeader
        eyebrow="Herramienta gratis"
        title="Temporizador de rounds"
        intro="Configura rounds, duración y descanso. Suena la campana al iniciar y terminar, y un aviso a los 10 segundos. Úsalo en tu casa, en el parque o donde entrenes."
      />
      <section className="on-dark cut-b -mt-14 bg-mat px-4 pb-32 pt-24 text-white [--cut:3.5rem] sm:px-6">
        <RoundTimer />
        <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-blue-100">
          Tip: sube el volumen. La pantalla se mantiene encendida mientras corre el temporizador en los navegadores compatibles.
        </p>
      </section>
      <CtaBand
        title="¿Listo para entrenar con entrenadores?"
        text="En Blue House Boxing entrenas con metodología, comunidad y entrenadores profesionales."
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Temporizador de rounds de boxeo",
          applicationCategory: "SportsApplication",
          operatingSystem: "Any",
          offers: { "@type": "Offer", price: 0, priceCurrency: "COP" },
          publisher: { "@id": `${SITE.url}/#gym` },
        }}
      />
    </>
  );
}
