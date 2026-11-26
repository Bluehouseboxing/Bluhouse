"use client";

import { useState } from "react";
import { ArrowLeft, MessageCircle, RotateCcw } from "lucide-react";
import { PROGRAMS, cop, waLink, type Program } from "@/lib/site";

type Who = "adulto" | "kid";
type Goal = "boxeo" | "fuerza" | "ambos";
type When = "am" | "cualquiera";

const byId = (id: string) => PROGRAMS.find((p) => p.id === id) as Program;

function recommend(who: Who, goal: Goal | null, when: When | null): { program: Program; why: string } {
  if (who === "kid") return { program: byId("kids"), why: "Es el programa pensado para niños y niñas de 6 a 12 años." };
  if (goal === "fuerza") return { program: byId("bets"), why: "BETS es preparación física dirigida e inteligente: fuerza y resistencia con método." };
  if (goal === "ambos")
    return { program: byId("emerald-full"), why: "Emerald Full combina boxeo y preparación física en un solo programa." };
  if (when === "am")
    return { program: byId("golden-gloves-am"), why: "Boxeo con entrenadores profesionales en la franja AM, a un precio más accesible." };
  return { program: byId("golden-gloves"), why: "Boxeo con entrenadores profesionales, a tu ritmo y con progresión." };
}

function Option({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="glass w-full rounded-xl px-5 py-4 text-left font-display text-xl font-bold uppercase tracking-wide text-white transition-all hover:border-cyan/60 hover:bg-white/10 active:scale-[0.99]"
    >
      {children}
    </button>
  );
}

export default function ProgramSelector() {
  const [step, setStep] = useState(0);
  const [who, setWho] = useState<Who>("adulto");
  const [goal, setGoal] = useState<Goal | null>(null);
  const [when, setWhen] = useState<When | null>(null);

  const reset = () => {
    setStep(0);
    setGoal(null);
    setWhen(null);
    setWho("adulto");
  };

  const result = step === 3 ? recommend(who, goal, when) : null;

  return (
    <div className="glass mx-auto max-w-2xl rounded-3xl p-6 sm:p-8" aria-live="polite">
      {step < 3 && (
        <div className="mb-6 flex items-center justify-between">
          <p className="round-tag">
            Pregunta {Math.min(step + 1, 3)} de {who === "kid" ? 1 : 3}
          </p>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="inline-flex items-center gap-1 text-sm text-slate-400 hover:text-white"
            >
              <ArrowLeft size={14} aria-hidden /> Atrás
            </button>
          )}
        </div>
      )}

      {step === 0 && (
        <>
          <h3 className="font-display text-3xl font-extrabold uppercase text-white">¿Quién va a entrenar?</h3>
          <div className="mt-5 grid gap-3">
            <Option
              onClick={() => {
                setWho("adulto");
                setStep(1);
              }}
            >
              Yo (adolescente o adulto)
            </Option>
            <Option
              onClick={() => {
                setWho("kid");
                setStep(3);
              }}
            >
              Mi hijo o hija (6 a 12 años)
            </Option>
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <h3 className="font-display text-3xl font-extrabold uppercase text-white">¿Qué quieres lograr?</h3>
          <div className="mt-5 grid gap-3">
            <Option
              onClick={() => {
                setGoal("boxeo");
                setStep(2);
              }}
            >
              Aprender a boxear
            </Option>
            <Option
              onClick={() => {
                setGoal("fuerza");
                setStep(3);
              }}
            >
              Ganar fuerza y ponerme en forma
            </Option>
            <Option
              onClick={() => {
                setGoal("ambos");
                setStep(3);
              }}
            >
              Las dos cosas
            </Option>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <h3 className="font-display text-3xl font-extrabold uppercase text-white">¿Cuándo prefieres entrenar?</h3>
          <div className="mt-5 grid gap-3">
            <Option
              onClick={() => {
                setWhen("am");
                setStep(3);
              }}
            >
              Por la mañana (AM)
            </Option>
            <Option
              onClick={() => {
                setWhen("cualquiera");
                setStep(3);
              }}
            >
              Me da igual, lo mejor
            </Option>
          </div>
        </>
      )}

      {result && (
        <div>
          <p className="round-tag">Tu programa ideal</p>
          <h3 className="font-display mt-3 text-5xl font-extrabold uppercase text-white">{result.program.name}</h3>
          <p className="text-sm font-semibold uppercase tracking-wider text-cyan">{result.program.focus}</p>
          <p className="mt-4 text-slate-300">{result.why}</p>
          <p className="font-display mt-5 text-4xl font-extrabold text-white">{cop(result.program.price)}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <a
              href={waLink(
                `Hola, hice el test en la web y me recomendaron ${result.program.name} (${cop(result.program.price)}). Quiero empezar, ¿qué horarios hay?`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <MessageCircle size={18} aria-hidden /> Empezar por WhatsApp
            </a>
            <button type="button" onClick={reset} className="btn btn-ghost">
              <RotateCcw size={16} aria-hidden /> Repetir test
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
