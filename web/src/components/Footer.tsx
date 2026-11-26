import Link from "next/link";
import { MapPin, MessageCircle } from "lucide-react";
import { LogoFull } from "./Logo";
import { ADDRESS_LINE, INSTAGRAM_URL, MAPS_URL, SITE, waLink } from "@/lib/site";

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
    <footer className="border-t border-white/10 bg-ink-2">
      <div className="ropes" aria-hidden />
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <LogoFull height={150} />
          <p className="mt-5 max-w-xs text-sm text-slate-400">
            Club premium de boxeo en Engativá, Bogotá. {SITE.tagline}
          </p>
        </div>

        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-widest text-white">Explora</h2>
          <ul className="mt-4 space-y-2 text-sm text-slate-400">
            <li><Link className="hover:text-white" href="/#programas">Programas</Link></li>
            <li><Link className="hover:text-white" href="/precios">Lista de precios</Link></li>
            <li><Link className="hover:text-white" href="/bets">BETS · Preparación física</Link></li>
            <li><Link className="hover:text-white" href="/boxeo-para-ninos">Boxeo para niños</Link></li>
            <li><Link className="hover:text-white" href="/boxeo-engativa">Boxeo en Engativá</Link></li>
            <li><Link className="hover:text-white" href="/herramientas/temporizador-de-boxeo">Temporizador de boxeo</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-widest text-white">Visítanos</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li className="flex gap-2">
              <MapPin size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                {ADDRESS_LINE}
              </a>
            </li>
            <li className="flex gap-2">
              <MessageCircle size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
              <a href={waLink()} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                WhatsApp {SITE.phoneDisplay}
              </a>
            </li>
            <li className="flex gap-2">
              <Instagram size={16} className="mt-0.5 shrink-0 text-cyan" aria-hidden />
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                @{SITE.instagram}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} {SITE.name}. Dream · Train · Fight.
      </div>
    </footer>
  );
}
