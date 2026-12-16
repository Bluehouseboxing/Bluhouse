"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { LEAD_SOURCES, waLink } from "@/lib/site";

type State = "idle" | "sending" | "done" | "error";

const INTERESTS = [
  { v: "UNSURE", l: "Aún no sé, quiero que me orienten" },
  { v: "BOX", l: "Boxeo" },
  { v: "BETS", l: "BETS (preparación física)" },
  { v: "KIDS", l: "Kids (6 a 12 años)" },
];

const field =
  "mt-1 block min-h-12 w-full border-2 border-white/70 bg-white px-4 text-lg text-ink placeholder:text-slate-500 focus:border-cyan focus:outline-none";

/** Formulario "Agenda tu clase": crea un lead en el CRM del club (vía /api/lead). Ley 1581: consentimiento explícito. */
export default function LeadForm() {
  const id = useId();
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          phone: data.get("phone"),
          interest: data.get("interest"),
          source: data.get("source"),
          consent: data.get("consent") === "on",
          website: data.get("website") ?? "",
        }),
      });
      if (res.ok) return setState("done");
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      setError(body.message ?? "No pudimos enviar tus datos. Escríbenos por WhatsApp.");
      setState("error");
    } catch {
      setError("No pudimos enviar tus datos. Revisa tu conexión o escríbenos por WhatsApp.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div role="status" className="border-2 border-cyan p-8">
        <CheckCircle2 size={36} className="text-cyan" aria-hidden />
        <h3 className="font-display mt-3 text-4xl font-black uppercase leading-none">¡Listo, recibimos tus datos!</h3>
        <p className="mt-3 text-lg text-blue-100">Te escribimos pronto por WhatsApp. Si prefieres, puedes escribirnos tú ahora.</p>
        <a href={waLink("Hola, acabo de dejar mis datos en la web para una clase de prueba.")} target="_blank" rel="noopener noreferrer" className="btn btn-cyan mt-5">
          <MessageCircle size={18} aria-hidden /> Escribir por WhatsApp
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate={false} aria-label="Agenda tu clase de prueba" className="space-y-5">
      <div>
        <label htmlFor={`${id}-name`} className="font-display text-xl font-bold uppercase tracking-wider">Tu nombre</label>
        <input id={`${id}-name`} name="name" required minLength={2} maxLength={100} autoComplete="name" className={field} />
      </div>
      <div>
        <label htmlFor={`${id}-phone`} className="font-display text-xl font-bold uppercase tracking-wider">Tu celular (WhatsApp)</label>
        <input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" required autoComplete="tel" placeholder="300 123 4567" className={field} />
      </div>
      <div>
        <label htmlFor={`${id}-interest`} className="font-display text-xl font-bold uppercase tracking-wider">¿Qué te interesa?</label>
        <select id={`${id}-interest`} name="interest" defaultValue="UNSURE" className={field}>
          {INTERESTS.map((i) => <option key={i.v} value={i.v}>{i.l}</option>)}
        </select>
      </div>
      {/* El mismo campo del papel que llenan en el club: saber cómo llegó cada persona ayuda al CRM a decidir dónde invertir. */}
      <div>
        <label htmlFor={`${id}-source`} className="font-display text-xl font-bold uppercase tracking-wider">¿Cómo supiste de nosotros?</label>
        <select id={`${id}-source`} name="source" required defaultValue="" className={field}>
          <option value="" disabled>Elige una opción</option>
          {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Señuelo anti-bots: invisible y fuera del orden de tabulación; un humano nunca lo llena. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Sitio web<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>

      <label className="flex items-start gap-3 text-base text-blue-100">
        <input type="checkbox" name="consent" required className="mt-1 h-6 w-6 shrink-0 accent-cyan" />
        <span>
          Autorizo a Blue House Boxing a usar mis datos para contactarme sobre clases y programas, según la{" "}
          <Link href="/privacidad" className="font-bold text-white underline underline-offset-4">política de privacidad</Link>.
        </span>
      </label>

      {error && <p role="alert" className="border-l-4 border-cyan bg-white/10 p-3 text-base font-semibold">{error}</p>}

      <button type="submit" disabled={state === "sending"} className="btn btn-cyan w-full disabled:opacity-60 sm:w-auto">
        {state === "sending" ? "Enviando..." : "Quiero mi clase de prueba"}
      </button>
    </form>
  );
}
