import type { CSSProperties } from "react";
import { AFORO } from "@/lib/site";

// Cifras del club. El número animado (.count) cuenta al entrar en pantalla; el texto real queda para lectores de pantalla.
const STATS = [
  { to: AFORO.minutos, unit: "min", label: "por sesión, con metodología semipersonalizada" },
  { to: AFORO.boxeo, unit: "personas", label: "aforo máximo del salón de boxeo" },
  { to: AFORO.bets, unit: "personas", label: "aforo máximo del salón BETS" },
  { to: 2023, from: 2000, unit: "", label: "abrimos el 28 de agosto" },
];

export default function Stats() {
  return (
    <section aria-label="Datos del club" className="mx-auto max-w-6xl px-4 pt-14 sm:px-6">
      <ul className="stagger grid grid-cols-2 gap-px border-2 border-ink bg-ink md:grid-cols-4">
        {STATS.map((s) => (
          <li key={s.label} className="reveal bg-white px-5 py-6">
            <p className="font-display text-6xl font-black leading-none text-ink">
              <span className="count" aria-hidden style={{ "--to": s.to, "--from": s.from ?? 0 } as CSSProperties} />
              <span className="sr-only">{s.to}</span>
              {s.unit && <span className="ml-1 text-2xl text-royal">{s.unit}</span>}
            </p>
            <p className="mt-2 text-sm text-body">{s.label}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
