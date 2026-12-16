import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import { SITE, waLink } from "@/lib/site";
import { fetchPublic, type PublicClass } from "@/lib/api";
import PageHeader from "@/components/PageHeader";
import WeeklySchedule from "@/components/WeeklySchedule";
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
        intro="Este es el horario semanal del club, por salón. Más abajo, las clases de los próximos 14 días con los cupos que quedan."
      />

      {/* Horario oficial (estático): siempre visible, aunque la API no responda. */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
        <h2 className="font-display mb-6 text-5xl font-black uppercase leading-none text-ink">Horario semanal</h2>
        <WeeklySchedule />
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <h2 className="font-display mb-6 text-5xl font-black uppercase leading-none text-ink">Próximas clases y cupos</h2>
        {classes && classes.length > 0 ? (
          <ScheduleBoard classes={classes} />
        ) : (
          <div className="border-2 border-ink p-8">
            <h3 className="font-display text-4xl font-black uppercase leading-none text-ink">
              {classes ? "Estamos publicando las próximas clases" : "No pudimos cargar los cupos ahora"}
            </h3>
            <p className="mt-3 max-w-xl text-lg text-body">
              Escríbenos y te confirmamos horarios y cupos por WhatsApp al {SITE.phoneDisplay}.
            </p>
            <a href={waLink("Hola, quiero saber los horarios de clases.")} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-6">
              <MessageCircle size={16} aria-hidden /> Pedir horarios por WhatsApp
            </a>
          </div>
        )}
      </section>

      <TrialBand />
    </>
  );
}
