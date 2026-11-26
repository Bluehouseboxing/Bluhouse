"use client";

import { useEffect, useRef } from "react";

interface Props {
  src: string;
  poster: string;
  className?: string;
  /** Texto accesible; el video es decorativo si se omite. */
  label?: string;
}

// Video en bucle, mudo y ligero. Respeta "reducir movimiento" y "ahorro de datos":
// en esos casos solo se muestra el póster (una imagen de ~30 KB).
export default function VideoLoop({ src, poster, className = "", label }: Props) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (reduce || conn?.saveData) {
      el.removeAttribute("src");
      el.load();
      return;
    }
    el.muted = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {});
        else el.pause();
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={label}
      aria-hidden={label ? undefined : true}
      tabIndex={-1}
    />
  );
}
