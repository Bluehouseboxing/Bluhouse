"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";

// WCAG 2.2.2: control para pausar el movimiento que dura más de 5 segundos (video, ticker, brillo).
export default function MotionToggle() {
  const [off, setOff] = useState(false);

  const toggle = () => {
    const next = !off;
    setOff(next);
    document.documentElement.dataset.motion = next ? "off" : "on";
    document.querySelectorAll("video").forEach((v) => {
      if (next) v.pause();
      else if (v.getAttribute("src")) v.play().catch(() => {});
    });
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={off}
      className="inline-flex min-h-11 items-center gap-2 px-3 text-xs font-semibold uppercase tracking-wider text-blue-100 hover:text-white"
    >
      {off ? <Play size={14} aria-hidden /> : <Pause size={14} aria-hidden />}
      {off ? "Reanudar animaciones" : "Pausar animaciones"}
    </button>
  );
}
