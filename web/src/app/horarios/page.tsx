import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import { SITE, waLink } from "@/lib/site";
import { fetchPublic, type PublicClass } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import ScheduleBoard from "@/components/ScheduleBoard";
import TrialBand from "@/components/TrialBand";

export const metadata: Metadata = pageMeta({
  title: "Horarios de clases de boxeo y BETS en Engativá",
  description:
    "Horario de clases de Blue House Boxing en Engativá, Bogotá: boxeo, BETS y Kids. Mira los cupos de los próximos días y reserva por WhatsApp.",
  path: "/horarios",
});

// Los horarios cambian: la página se regenera cada minuto con lo que publica el club en su sistema.
export const revalidate = 60;

export default async function HorariosPage() {
  const classes = await fetchPublic<PublicClass[]>("/schedule?days=14", 60);

  return (
    <>
      <PageHeader
        eyebrow="Horarios"
        title="Elige tu hora y reserva tu cupo"
        intro="Estas son las clases de los próximos 14 días. Los cupos se actualizan con lo que reserva la comunidad."
      />
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6">
        {classes && classes.length > 0 ? (
          <ScheduleBoard classes={classes} />
        ) : (
          <div className="border-2 border-navy p-8">
            <h2 className="font-display text-4xl font-black uppercase leading-none text-navy">
              {classes ? "Estamos publicando el horario" : "No pudimos cargar el horario ahora"}
            </h2>
            <p className="mt-3 max-w-xl text-lg text-body">
              Escríbenos y te confirmamos horarios y cupos por WhatsApp al {SITE.phoneDisplay}.
            </p>
            <a href={waLink("Hola, quiero saber los horarios de clases.")} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">
              <MessageCircle size={18} aria-hidden /> Pedir horarios por WhatsApp
            </a>
          </div>
        )}
      </section>

      <TrialBand />
    </>
  );
}
