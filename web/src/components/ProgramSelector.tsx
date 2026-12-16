"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, RotateCcw } from "lucide-react";
import { PROGRAMS, cop, waLink, type Program } from "@/lib/site";

type Who = "adulto" | "kid";
type Goal = "boxeo" | "fuerza" | "ambos";
type When = "am" | "cualquiera";

function recommend(byId: (id: string) => Program, who: Who, goal: Goal | null, when: When | null): { program: Program; why: string } {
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
      className="w-full border-2 border-ink bg-white px-5 py-4 text-left font-display text-2xl font-black uppercase tracking-wide text-ink transition-colors hover:bg-ink hover:text-white active:translate-y-px"
    >
      {children}
    </button>
  );
}

export default function ProgramSelector({ programs = PROGRAMS }: { programs?: Program[] }) {
  const byId = (id: string) => programs.find((p) => p.id === id) as Program;
  const [step, setStep] = useState(0);
  const [who, setWho] = useState<Who>("adulto");
  const [goal, setGoal] = useState<Goal | null>(null);
  const [when, setWhen] = useState<When | null>(null);

  // Al cambiar de paso el botón pulsado se desmonta: llevamos el foco al nuevo panel para teclado y lector de pantalla.
  const panelRef = useRef<HTMLDivElement>(null);
  const lastStep = useRef(step);
  useEffect(() => {
    // Solo al cambiar de paso, nunca al montar: en desarrollo React ejecuta los efectos dos veces (Strict Mode)
    // y la bandera "primer render" se gastaba en la primera, así que el foco desplazaba la página hasta aquí al cargar.
    if (lastStep.current === step) return;
    lastStep.current = step;
    panelRef.current?.focus();
  }, [step]);

  const reset = () => {
    setStep(0);
    setGoal(null);
    setWhen(null);
    setWho("adulto");
  };

  const result = step === 3 ? recommend(byId, who, goal, when) : null;

  return (
    <div className="mx-auto max-w-2xl border-2 border-ink bg-white p-6 shadow-[10px_10px_0_0_var(--color-cyan)] sm:p-9">
      {step < 3 && (
        <div className="mb-6 flex items-center justify-between">
          <p className="eyebrow !text-royal">
            Pregunta {Math.min(step + 1, 3)} de {who === "kid" ? 1 : 3}
          </p>
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="inline-flex min-h-11 items-center gap-1 px-2 text-sm font-semibold text-body underline underline-offset-4 hover:text-ink"
            >
              <ArrowLeft size={14} aria-hidden /> Atrás
            </button>
          )}
        </div>
      )}

      <div ref={panelRef} tabIndex={-1} className="outline-none" aria-live="polite">
      {step === 0 && (
        <>
          <h3 className="font-display text-5xl font-black uppercase leading-none text-ink">¿Quién va a entrenar?</h3>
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
          <h3 className="font-display text-5xl font-black uppercase leading-none text-ink">¿Qué quieres lograr?</h3>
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
          <h3 className="font-display text-5xl font-black uppercase leading-none text-ink">¿Cuándo prefieres entrenar?</h3>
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
          <p className="eyebrow !text-royal">Tu programa ideal</p>
          <h3 className="font-display mt-2 text-7xl font-black uppercase leading-none text-ink">{result.program.name}</h3>
          <p className="font-display text-xl font-bold uppercase tracking-wider text-royal">{result.program.focus}</p>
          <p className="mt-4 text-lg text-body">{result.why}</p>
          <p className="font-display mt-5 text-6xl font-black text-ink">{cop(result.program.price)}</p>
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
    </div>
  );
}
