import Link from "next/link";
import { Clock, MapPin, MessageCircle } from "lucide-react";
import { LogoFull } from "./Logo";
import MotionToggle from "./MotionToggle";
import { ADDRESS_LINE, INSTAGRAM_URL, MAPS_URL, OPENING_HOURS, SITE, waLink } from "@/lib/site";

// lucide-react v1 ya no incluye íconos de marca: Instagram va como SVG propio.
function Instagram({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer className="on-dark bg-ink text-white">
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <LogoFull height={150} />
          <p className="mt-5 max-w-xs text-sm text-blue-100">
            Club premium de boxeo en Engativá, Bogotá. {SITE.tagline}
          </p>
        </div>

        <div>
          <p className="font-display text-2xl font-black uppercase tracking-wider text-white">Explora</p>
          <ul className="mt-4 space-y-2 text-sm text-blue-100">
            <li><Link className="hover:text-cyan" href="/#programas">Programas</Link></li>
            <li><Link className="hover:text-cyan" href="/horarios">Horarios</Link></li>
            <li><Link className="hover:text-cyan" href="/precios">Lista de precios</Link></li>
            <li><Link className="hover:text-cyan" href="/bets">BETS · Preparación física</Link></li>
            <li><Link className="hover:text-cyan" href="/boxeo-para-ninos">Boxeo para niños</Link></li>
            <li><Link className="hover:text-cyan" href="/tienda">Tienda</Link></li>
            <li><Link className="hover:text-cyan" href="/boxeo-engativa">Boxeo en Engativá</Link></li>
            <li><Link className="hover:text-cyan" href="/herramientas/temporizador-de-boxeo">Temporizador de boxeo</Link></li>
            <li><Link className="hover:text-cyan" href="/privacidad">Política de privacidad</Link></li>
          </ul>
        </div>

        <div>
          <p className="font-display text-2xl font-black uppercase tracking-wider text-white">Visítanos</p>
          <ul className="mt-4 space-y-3 text-sm text-blue-100">
            <li className="flex gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="hover:text-cyan">
                {ADDRESS_LINE}
              </a>
            </li>
            <li className="flex gap-2">
              <Clock size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
              <ul className="space-y-0.5">
                {OPENING_HOURS.map((h) => <li key={h}>{h}</li>)}
              </ul>
            </li>
            <li className="flex gap-2">
              <MessageCircle size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
              <a href={waLink()} target="_blank" rel="noopener noreferrer" className="hover:text-cyan">
                WhatsApp {SITE.phoneDisplay}
              </a>
            </li>
            <li className="flex gap-2">
              <Instagram size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-cyan">
                @{SITE.instagram}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="flex flex-col items-center justify-between gap-1 border-t border-white/5 px-4 py-3 text-xs text-blue-100 sm:flex-row sm:px-6">
        <p>© {new Date().getFullYear()} {SITE.name}. Dream · Train · Fight.</p>
        <MotionToggle />
      </div>
    </footer>
  );
}
