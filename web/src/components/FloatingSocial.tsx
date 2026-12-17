"use client";

import { useEffect, useRef, useState } from "react";
import { Share2, X } from "lucide-react";
import { FaFacebookF, FaInstagram, FaWhatsapp } from "react-icons/fa6";
import { FACEBOOK_URL, INSTAGRAM_URL, waLink } from "@/lib/site";

// Solo cuentas confirmadas del club. Para sumar otra red, agrega una entrada aquí.
const LINKS = [
  { label: "Escríbenos por WhatsApp", href: waLink("Hola, quiero agendar una clase en Blue House Boxing."), Icon: FaWhatsapp, color: "bg-[#25D366]" },
  { label: "Síguenos en Instagram", href: INSTAGRAM_URL, Icon: FaInstagram, color: "bg-[linear-gradient(45deg,#f09433,#dc2743,#bc1888)]" },
  { label: "Síguenos en Facebook", href: FACEBOOK_URL, Icon: FaFacebookF, color: "bg-[#1877F2]" },
];

export default function FloatingSocial() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col-reverse items-center gap-3 sm:bottom-6 sm:right-6">
      <button
        ref={toggle}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="redes-flotantes"
        aria-label={open ? "Cerrar redes sociales" : "Abrir redes sociales"}
        className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white bg-ink text-cyan shadow-lg transition-transform hover:-translate-y-0.5"
      >
        {open ? <X size={26} aria-hidden /> : <Share2 size={24} aria-hidden />}
      </button>
      <ul id="redes-flotantes" hidden={!open} className="space-y-3">
        {LINKS.map(({ label, href, Icon, color }) => (
          <li key={label}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={label}
              onClick={() => setOpen(false)}
              className={`flex h-12 w-12 items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-110 ${color}`}
            >
              <Icon size={24} aria-hidden />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
