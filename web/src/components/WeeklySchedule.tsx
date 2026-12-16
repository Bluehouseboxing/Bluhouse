import { AFORO, WEEKLY_SCHEDULE } from "@/lib/site";

// Horario semanal oficial del club: una tarjeta por salón, columnas por día. Es estático (lo entregó el club);
// las clases con cupos en tiempo real salen de la API en ScheduleBoard.
export default function WeeklySchedule() {
  return (
    <div className="stagger space-y-8">
      {WEEKLY_SCHEDULE.rows.map((row) => (
        <section key={row.id} aria-labelledby={`ws-${row.id}`} className="reveal border-2 border-ink bg-white">
          <header className="on-dark flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 bg-ink px-5 py-3 text-white">
            <h3 id={`ws-${row.id}`} className="font-display text-3xl font-black uppercase leading-none">
              {row.title}
            </h3>
            <p className="font-display text-sm font-bold uppercase tracking-[0.2em] text-cyan">{row.note}</p>
          </header>
          <div className="grid grid-cols-1 divide-y-2 divide-ink md:grid-cols-3 md:divide-x-2 md:divide-y-0">
            {row.cells.map((times, i) => (
              <div key={WEEKLY_SCHEDULE.days[i]} className="px-5 py-4">
                <p className="eyebrow !text-sm">{WEEKLY_SCHEDULE.days[i]}</p>
                {times.length ? (
                  <ul className="mt-3 space-y-1.5">
                    {times.map((s) => (
                      <li key={s.t + s.m} className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-display text-3xl font-black leading-none text-ink">{s.t}</span>
                        <span className="text-sm text-body">{s.m}</span>
                        {s.tag && (
                          <span className="font-display text-xs font-bold uppercase tracking-wider text-royal">{s.tag}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-body">Sin sesión</p>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="text-sm text-body">
        Todas las sesiones duran {AFORO.minutos} minutos. Los cupos se confirman por WhatsApp.
      </p>
    </div>
  );
}
