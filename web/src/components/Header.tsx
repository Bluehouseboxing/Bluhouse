import Link from "next/link";
import { Menu, MessageCircle, X } from "lucide-react";
import { LogoMark } from "./Logo";
import { SITE, waLink } from "@/lib/site";

const NAV = [
  { href: "/#programas", label: "Programas" },
  { href: "/precios", label: "Precios" },
  { href: "/bets", label: "BETS" },
  { href: "/boxeo-para-ninos", label: "Kids" },
  { href: "/herramientas/temporizador-de-boxeo", label: "Temporizador" },
];

// Server component: el menú móvil usa <details>, sin JavaScript en el cliente.
export default function Header() {
  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-ink/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3" aria-label={`${SITE.name} — inicio`}>
          <LogoMark height={36} />
          <span className="font-display hidden whitespace-nowrap text-xl font-bold uppercase tracking-wider text-white min-[440px]:inline">
            Blue House <span className="text-cyan">Boxing</span>
          </span>
        </Link>

        <nav aria-label="Principal" className="hidden items-center gap-7 lg:flex">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="text-sm font-medium text-slate-300 transition-colors hover:text-white">
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={waLink("Hola, quiero información sobre Blue House Boxing.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary !min-h-10 !px-4 !py-2 !text-sm"
          >
            <MessageCircle size={16} aria-hidden /> <span className="hidden sm:inline">WhatsApp</span>
            <span className="sm:hidden">Escríbenos</span>
          </a>

          <details className="group relative lg:hidden">
            <summary className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 text-white" aria-label="Abrir menú">
              <Menu size={20} className="group-open:hidden" aria-hidden />
              <X size={20} className="hidden group-open:block" aria-hidden />
            </summary>
            <nav
              aria-label="Menú móvil"
              className="absolute right-0 top-12 w-64 rounded-xl border border-white/10 bg-ink-2 p-2 shadow-2xl"
            >
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="block rounded-lg px-4 py-3 font-display text-lg font-semibold uppercase tracking-wider text-white hover:bg-white/10"
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
