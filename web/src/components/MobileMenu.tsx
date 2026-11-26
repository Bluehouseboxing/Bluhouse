"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Menu, X } from "lucide-react";

interface Item {
  href: string;
  label: string;
}

// Menú móvil sobre <details> (funciona sin JS) + isla cliente que lo cierra al navegar,
// con Escape (devolviendo el foco al botón) y al hacer clic fuera.
export default function MobileMenu({ items }: { items: Item[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current;
      if (e.key === "Escape" && el?.open) {
        el.open = false;
        el.querySelector("summary")?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      const el = ref.current;
      if (el?.open && !el.contains(e.target as Node)) el.open = false;
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <details ref={ref} className="group relative lg:hidden">
      <summary className="flex h-11 w-11 items-center justify-center border-2 border-white/40 text-white">
        <Menu size={20} className="group-open:hidden" aria-hidden />
        <X size={20} className="hidden group-open:block" aria-hidden />
        <span className="sr-only">Menú</span>
      </summary>
      <nav aria-label="Menú móvil" className="absolute right-0 top-12 w-64 border-2 border-white bg-navy p-2 shadow-[6px_6px_0_0_var(--color-cyan)]">
        {items.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={pathname === n.href ? "page" : undefined}
            className="block px-4 py-3 font-display text-xl font-bold uppercase tracking-wider text-white hover:bg-royal"
          >
            {n.label}
          </Link>
        ))}
      </nav>
    </details>
  );
}
