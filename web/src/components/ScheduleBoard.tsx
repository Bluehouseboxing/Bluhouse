"use client";

import { useMemo, useState } from "react";
import { MessageCircle } from "lucide-react";
import { SITE, waLink } from "@/lib/site";
import type { PublicClass } from "@/lib/api";

const TZ = "America/Bogota"; // el servidor y el navegador pueden estar en otra zona: se fija la del club

const PROGRAM_LABEL: Record<PublicClass["program"], string> = { BOX: "Boxeo", BETS: "BETS", BOX_KIDS: "Kids" };
const FILTERS: { key: "ALL" | PublicClass["program"]; label: string }[] = [
  { key: "ALL", label: "Todo" },
  { key: "BOX", label: "Boxeo" },
  { key: "BETS", label: "BETS" },
  { key: "BOX_KIDS", label: "Kids" },
];

const dayKey = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ }); // YYYY-MM-DD
const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString("es-CO", { timeZone: TZ, hour: "numeric", minute: "2-digit" }).replace(/\s/g, " ");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function dayTitle(key: string, todayKey: string, tomorrowKey: string) {
  const d = new Date(`${key}T12:00:00-05:00`);
  const long = cap(d.toLocaleDateString("es-CO", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }));
  return key === todayKey ? `Hoy · ${long}` : key === tomorrowKey ? `Mañana · ${long}` : long;
}

export default function ScheduleBoard({ classes }: { classes: PublicClass[] }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("ALL");

  const { days, todayKey, tomorrowKey } = useMemo(() => {
    const now = new Date();
    const todayKey = dayKey(now.toISOString());
    const tomorrowKey = dayKey(new Date(now.getTime() + 24 * 3600 * 1000).toISOString());
    const map = new Map<string, PublicClass[]>();
    for (const c of classes) {
      if (filter !== "ALL" && c.program !== filter) continue;
      const k = dayKey(c.starts_at);
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    return { days: [...map.entries()], todayKey, tomorrowKey };
  }, [classes, filter]);

  return (
    <div>
      <div role="group" aria-label="Filtrar por programa" className="mb-8 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
            className={`min-h-11 border-2 border-navy px-5 font-display text-xl font-black uppercase tracking-wide transition-colors ${
              filter === f.key ? "bg-navy text-white" : "bg-white text-navy hover:bg-navy/10"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {days.length === 0 && (
        <p className="border-2 border-dashed border-navy/40 p-8 text-center text-lg text-body">
          No hay clases de este programa en los próximos días. Escríbenos y te confirmamos horarios.
        </p>
      )}

      <div className="space-y-10">
        {days.map(([key, list]) => (
          <section key={key} aria-labelledby={`d-${key}`}>
            <h2 id={`d-${key}`} className="font-display mb-3 border-b-2 border-navy pb-2 text-3xl font-black uppercase leading-none text-navy">
              {dayTitle(key, todayKey, tomorrowKey)}
            </h2>
            <ul className="divide-y divide-line">
              {list.map((c) => {
                const label = PROGRAM_LABEL[c.program];
                const when = `${dayTitle(key, todayKey, tomorrowKey).replace(/^(Hoy|Mañana) · /, "")} a las ${timeOf(c.starts_at)}`;
                return (
                  <li key={c.starts_at + c.title} className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4">
                    <span className="font-display w-28 shrink-0 text-4xl font-black leading-none text-navy">{timeOf(c.starts_at)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-2xl font-black uppercase leading-tight text-navy">{c.title}</span>
                      <span className="mt-1 inline-block bg-navy px-2 py-0.5 text-xs font-bold uppercase tracking-[0.15em] text-white">{label}</span>
                    </span>
                    <span className={`w-28 text-sm font-bold ${c.available ? "text-[#1a6b3a]" : "text-[#b3261e]"}`}>
                      {c.available ? (c.spots_left >= 10 ? "Cupos disponibles" : `Quedan ${c.spots_left}`) : "Clase llena"}
                    </span>
                    <a
                      href={waLink(`Hola, quiero reservar ${c.title} (${label}) el ${when}. ¿Hay cupo?`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${c.available ? "Reservar" : "Preguntar por la lista de espera de"} ${c.title}, ${when}, por WhatsApp`}
                      className="btn btn-primary !min-h-11 !px-4 !py-2 !text-base max-sm:w-full"
                    >
                      <MessageCircle size={16} aria-hidden /> {c.available ? "Reservar" : "Lista de espera"}
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-10 text-sm text-body">Horarios de Bogotá (hora local). Los cupos se confirman por WhatsApp al {SITE.phoneDisplay}.</p>
    </div>
  );
}
