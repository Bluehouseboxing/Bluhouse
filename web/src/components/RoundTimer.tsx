"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Minus, Pause, Play, Plus, RotateCcw } from "lucide-react";

type Phase = "idle" | "warmup" | "round" | "rest" | "done";

interface Config {
  rounds: number;
  roundSec: number;
  restSec: number;
}

const PRESETS: { label: string; cfg: Config }[] = [
  { label: "Principiante", cfg: { rounds: 6, roundSec: 120, restSec: 60 } },
  { label: "Cardio boxeo", cfg: { rounds: 12, roundSec: 180, restSec: 60 } },
  { label: "Amateur", cfg: { rounds: 3, roundSec: 180, restSec: 60 } },
  { label: "Sparring", cfg: { rounds: 8, roundSec: 180, restSec: 60 } },
];
const WARMUP_SEC = 10;

const fmt = (s: number) => {
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
};

function Stepper({
  label,
  value,
  display,
  onChange,
  step,
  min,
  max,
}: {
  label: string;
  value: number;
  display: string;
  onChange: (v: number) => void;
  step: number;
  min: number;
  max: number;
}) {
  return (
    <div className="glass rounded-xl p-3 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">{label}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-label={`Menos ${label}`}
          onClick={() => onChange(Math.max(min, value - step))}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-white hover:bg-white/10"
        >
          <Minus size={16} aria-hidden />
        </button>
        <span className="font-display text-2xl font-bold text-white">{display}</span>
        <button
          type="button"
          aria-label={`Más ${label}`}
          onClick={() => onChange(Math.min(max, value + step))}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-white hover:bg-white/10"
        >
          <Plus size={16} aria-hidden />
        </button>
      </div>
    </div>
  );
}

export default function RoundTimer() {
  const [cfg, setCfg] = useState<Config>(PRESETS[1].cfg);
  const [phase, setPhase] = useState<Phase>("idle");
  const [round, setRound] = useState(1);
  const [left, setLeft] = useState(cfg.roundSec);
  const [running, setRunning] = useState(false);

  const audio = useRef<AudioContext | null>(null);
  const endAt = useRef(0);
  const warned = useRef(false);
  const wake = useRef<{ release: () => Promise<void> } | null>(null);

  const ctx = () => {
    if (!audio.current) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      audio.current = new AC();
    }
    if (audio.current.state === "suspended") void audio.current.resume();
    return audio.current;
  };

  const tone = useCallback((freq: number, dur: number, vol = 0.4, type: OscillatorType = "sine", at = 0) => {
    const c = ctx();
    const t0 = c.currentTime + at;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }, []);

  // Campana: tres golpes metálicos (inicio de round) o uno (fin).
  const bell = useCallback(
    (times: number) => {
      for (let i = 0; i < times; i++) {
        tone(880, 1.2, 0.35, "sine", i * 0.35);
        tone(1320, 0.9, 0.18, "triangle", i * 0.35);
      }
    },
    [tone],
  );
  const clapper = useCallback(() => {
    tone(1800, 0.08, 0.3, "square");
    tone(1800, 0.08, 0.3, "square", 0.12);
  }, [tone]);

  const startPhase = useCallback((p: Phase, sec: number) => {
    setPhase(p);
    setLeft(sec);
    endAt.current = Date.now() + sec * 1000;
    warned.current = false;
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setLeft(remaining);
      if (phase === "round" && remaining === 10 && !warned.current && cfg.roundSec > 20) {
        warned.current = true;
        clapper();
      }
      if (phase === "warmup" && remaining <= 3 && remaining > 0 && !warned.current) {
        warned.current = true;
        tone(660, 0.15, 0.3);
      }
      if (remaining > 0) return;
      if (phase === "warmup") {
        bell(3);
        startPhase("round", cfg.roundSec);
      } else if (phase === "round") {
        bell(1);
        if (round >= cfg.rounds) {
          setPhase("done");
          setRunning(false);
        } else {
          startPhase("rest", cfg.restSec);
        }
      } else if (phase === "rest") {
        bell(3);
        setRound((r) => r + 1);
        startPhase("round", cfg.roundSec);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [running, phase, round, cfg, bell, clapper, tone, startPhase]);

  // Mantener la pantalla encendida mientras corre (si el navegador lo permite).
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    if (running && nav.wakeLock) {
      nav.wakeLock.request("screen").then((l) => (wake.current = l)).catch(() => {});
    }
    return () => {
      wake.current?.release().catch(() => {});
      wake.current = null;
    };
  }, [running]);

  const start = () => {
    ctx();
    if (phase === "idle" || phase === "done") {
      setRound(1);
      startPhase("warmup", WARMUP_SEC);
    } else {
      endAt.current = Date.now() + left * 1000;
    }
    setRunning(true);
  };
  const pause = () => setRunning(false);
  const reset = () => {
    setRunning(false);
    setPhase("idle");
    setRound(1);
    setLeft(cfg.roundSec);
  };
  const update = (patch: Partial<Config>) => {
    const next = { ...cfg, ...patch };
    setCfg(next);
    if (phase === "idle") setLeft(next.roundSec);
  };

  const total = phase === "warmup" ? WARMUP_SEC : phase === "rest" ? cfg.restSec : cfg.roundSec;
  const progress = phase === "idle" || phase === "done" ? 0 : 1 - left / total;
  const tone_ = phase === "rest" ? "text-cyan" : phase === "warmup" ? "text-amber-300" : "text-white";
  const label =
    phase === "idle" ? "Listo" : phase === "warmup" ? "Prepárate" : phase === "rest" ? "Descanso" : phase === "done" ? "¡Terminaste!" : `Round ${round} / ${cfg.rounds}`;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Preajustes">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            disabled={running}
            onClick={() => {
              setCfg(p.cfg);
              setLeft(p.cfg.roundSec);
              setPhase("idle");
              setRound(1);
            }}
            className="rounded-full border border-white/15 px-4 py-2 text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-40"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div
        className={`glass relative mt-6 overflow-hidden rounded-3xl p-8 text-center ${
          phase === "rest" ? "ring-1 ring-cyan/60" : phase === "round" ? "ring-1 ring-white/30" : ""
        }`}
        role="timer"
        aria-live="off"
      >
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-1.5 bg-cyan transition-[width] duration-200"
          style={{ width: `${progress * 100}%` }}
        />
        <p className="round-tag justify-center">{label}</p>
        <p className={`font-display mt-2 text-[6.5rem] font-extrabold leading-none tabular-nums sm:text-[10rem] ${tone_}`}>{fmt(left)}</p>
        <p className="sr-only" aria-live="polite">
          {label}
        </p>

        <div className="mt-8 flex justify-center gap-3">
          {running ? (
            <button type="button" onClick={pause} className="btn btn-ghost">
              <Pause size={18} aria-hidden /> Pausar
            </button>
          ) : (
            <button type="button" onClick={start} className="btn btn-primary">
              <Play size={18} aria-hidden /> {phase === "idle" || phase === "done" ? "Iniciar" : "Continuar"}
            </button>
          )}
          <button type="button" onClick={reset} className="btn btn-ghost" aria-label="Reiniciar">
            <RotateCcw size={18} aria-hidden />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Stepper label="Rounds" value={cfg.rounds} display={String(cfg.rounds)} step={1} min={1} max={30} onChange={(v) => update({ rounds: v })} />
        <Stepper label="Round" value={cfg.roundSec} display={fmt(cfg.roundSec)} step={15} min={30} max={600} onChange={(v) => update({ roundSec: v })} />
        <Stepper label="Descanso" value={cfg.restSec} display={fmt(cfg.restSec)} step={15} min={0} max={300} onChange={(v) => update({ restSec: v })} />
      </div>
    </div>
  );
}
