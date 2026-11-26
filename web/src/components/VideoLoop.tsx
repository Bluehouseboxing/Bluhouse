"use client";

import { useEffect, useRef } from "react";

interface Props {
  src: string;
  poster: string;
  className?: string;
  /** Texto accesible; el video es decorativo si se omite. */
  label?: string;
}

const motionOff = () => document.documentElement.dataset.motion === "off";

// Video en bucle, mudo y ligero. No descarga nada hasta que está a la vista, y respeta
// "reducir movimiento", "ahorro de datos" y el botón "Pausar animaciones" (WCAG 2.2.2):
// en esos casos solo se muestra el póster (una imagen de ~30 KB).
export default function VideoLoop({ src, poster, className = "", label }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (reduce || conn?.saveData) return;

    el.muted = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !motionOff()) {
          if (!el.getAttribute("src")) el.setAttribute("src", src);
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [src]);

  return (
    <video
      ref={ref}
      className={className}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      aria-hidden={label ? undefined : true}
      tabIndex={-1}
    />
  );
}
