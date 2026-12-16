import { Baby, Dumbbell, MessageCircle, Swords } from "lucide-react";
import { PACKS, PROGRAMS, cop, waLink, type Pack, type Program } from "@/lib/site";

function ProgramIcon({ goal }: { goal: Program["goal"] }) {
  const common = { size: 28, strokeWidth: 1.75, "aria-hidden": true } as const;
  if (goal === "kids") return <Baby {...common} />;
  if (goal === "fuerza") return <Dumbbell {...common} />;
  return <Swords {...common} />;
}

// La cartelera: una fila por programa, como en el póster de precios del club.
export function ProgramCards({ programs = PROGRAMS }: { programs?: Program[] }) {
  return (
    <ul className="stagger flex flex-col gap-3">
      {programs.map((p) => (
        <li key={p.id} className="reveal flex flex-col overflow-hidden border-2 border-ink bg-white md:flex-row">
          <div
            className={`on-dark flex flex-1 items-center gap-5 px-5 py-5 text-white sm:px-7 md:pr-14 md:[clip-path:polygon(0_0,100%_0,calc(100%-30px)_100%,0_100%)] ${
              p.highlight ? "bg-royal md:py-8" : "bg-ink"
            }`}
          >
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center ${p.highlight ? "bg-white text-royal" : "bg-royal text-white"}`}>
              <ProgramIcon goal={p.goal} />
            </span>
            <div className="min-w-0">
              {p.highlight && <p className="eyebrow !text-sm !text-white">El más completo</p>}
              <h3 className={`font-display font-black uppercase leading-none ${p.highlight ? "text-5xl sm:text-6xl" : "text-4xl"}`}>{p.name}</h3>
              <p className={`font-display mt-1 text-xl font-bold uppercase tracking-wider ${p.highlight ? "text-white" : "text-cyan"}`}>{p.focus}</p>
              <p className="mt-2 hidden max-w-xl text-sm text-blue-50 sm:block">{p.blurb}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-7 md:min-w-[22rem] md:flex-nowrap">
            <p className={`font-display font-black leading-none text-ink ${p.highlight ? "text-6xl" : "text-5xl"}`}>{cop(p.price)}</p>
            <a
              href={waLink(`Hola, me interesa el programa ${p.name} (${cop(p.price)}). ¿Me das información?`)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Quiero este: ${p.name}, preguntar por WhatsApp`}
              className="btn btn-primary !min-h-11 !px-4 !py-2 !text-base max-sm:w-full"
            >
              <MessageCircle size={16} aria-hidden /> Quiero este
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}

// El bono de entrenamientos como boletos de entrada.
export function PackTable({ packs = PACKS }: { packs?: Pack[] }) {
  return (
    <ul className="stagger grid grid-cols-2 gap-5 md:grid-cols-4">
      {packs.map((pk) => (
        <li key={pk.sessions} className="reveal stub px-4 py-6 text-center">
          <p className="font-display text-8xl font-black leading-[0.8] text-ink">{pk.sessions}</p>
          <p className="mt-2 text-xs font-bold uppercase tracking-[0.2em] text-body">
            {pk.sessions === 1 ? "entrenamiento" : "entrenamientos"}
          </p>
          <div className="mx-auto my-4 w-4/5 border-t-2 border-dashed border-ink/40" aria-hidden />
          <p className="font-display text-4xl font-black text-royal">{cop(pk.price)}</p>
        </li>
      ))}
    </ul>
  );
}
