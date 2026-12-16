import Link from "next/link";
import { MessageCircle } from "lucide-react";
import MobileMenu from "./MobileMenu";
import { LogoMark } from "./Logo";
import { SITE, waLink } from "@/lib/site";

const NAV = [
  { href: "/#programas", label: "Programas" },
  { href: "/horarios", label: "Horarios" },
  { href: "/precios", label: "Precios" },
  { href: "/bets", label: "BETS" },
  { href: "/boxeo-para-ninos", label: "Kids" },
  { href: "/tienda", label: "Tienda" },
  { href: "/boxeo-engativa", label: "Engativá" },
  { href: "/herramientas/temporizador-de-boxeo", label: "Temporizador" },
];

export default function Header() {
  return (
    <header className="on-dark fixed inset-x-0 top-0 z-50 bg-ink text-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label={`${SITE.name} — inicio`}>
          <LogoMark height={38} />
          <span className="font-display hidden whitespace-nowrap text-2xl font-black uppercase leading-none tracking-wide min-[440px]:inline">
            Blue House <span className="text-cyan">Boxing</span>
          </span>
        </Link>

        {/* Con ocho entradas el menú solo cabe desde 1280 px; entre 1024 y 1279 se usa el menú desplegable. */}
        <nav aria-label="Principal" className="hidden items-center gap-6 xl:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="font-display relative text-lg font-bold uppercase tracking-wider text-blue-100 transition-colors after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:bg-cyan after:transition-transform after:duration-200 hover:text-white hover:after:scale-x-100 focus-visible:after:scale-x-100"
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <a
            href={waLink("Hola, quiero información sobre Blue House Boxing.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-cyan !min-h-10 !px-5 !py-2 !text-base"
          >
            <MessageCircle size={16} aria-hidden /> <span className="hidden sm:inline">WhatsApp</span>
            <span className="sm:hidden">Escríbenos</span>
          </a>
          <MobileMenu items={NAV} />
        </div>
      </div>
    </header>
  );
}
