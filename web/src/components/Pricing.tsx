import { Baby, Dumbbell, MessageCircle, Swords } from "lucide-react";
import { PACKS, PROGRAMS, cop, waLink, type Program } from "@/lib/site";

function ProgramIcon({ goal }: { goal: Program["goal"] }) {
  const common = { size: 22, "aria-hidden": true } as const;
  if (goal === "kids") return <Baby {...common} />;
  if (goal === "fuerza") return <Dumbbell {...common} />;
  return <Swords {...common} />;
}

export function ProgramCards() {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {PROGRAMS.map((p) => (
        <li
          key={p.id}
          className={`reveal glass relative flex flex-col rounded-2xl p-6 ${
            p.highlight ? "ring-1 ring-cyan/60 shadow-[0_0_60px_-20px_rgba(1,158,255,0.6)] lg:col-span-1" : ""
          }`}
        >
          {p.highlight && (
            <span className="absolute -top-3 left-6 rounded-full bg-cyan px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-ink">
              El más completo
            </span>
          )}
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-royal/30 text-cyan">
            <ProgramIcon goal={p.goal} />
          </div>
          <h3 className="font-display mt-4 text-3xl font-extrabold uppercase text-white">{p.name}</h3>
          <p className="text-sm font-semibold uppercase tracking-wider text-cyan">{p.focus}</p>
          <p className="mt-3 flex-1 text-sm text-slate-300">{p.blurb}</p>
          <div className="mt-5 flex items-end justify-between gap-3 border-t border-white/10 pt-4">
            <p className="font-display text-3xl font-extrabold text-white">{cop(p.price)}</p>
            <a
              href={waLink(`Hola, me interesa el programa ${p.name} (${cop(p.price)}). ¿Me das información?`)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-white/10"
              aria-label={`Preguntar por ${p.name} en WhatsApp`}
            >
              <MessageCircle size={14} aria-hidden /> Quiero este
            </a>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PackTable() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {PACKS.map((pk) => (
        <div key={pk.sessions} className="reveal glass rounded-2xl p-5 text-center">
          <p className="font-display text-6xl font-extrabold leading-none text-white">{pk.sessions}</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            {pk.sessions === 1 ? "entrenamiento" : "entrenamientos"}
          </p>
          <p className="font-display mt-3 text-2xl font-bold text-cyan">{cop(pk.price)}</p>
        </div>
      ))}
    </div>
  );
}
