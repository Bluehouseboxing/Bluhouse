import { MessageCircle } from "lucide-react";
import { waLink } from "@/lib/site";

export default function FloatingWhatsApp() {
  return (
    <a
      href={waLink("Hola, quiero agendar una clase en Blue House Boxing.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className="fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center bg-[#25D366] text-[#031029] shadow-[4px_4px_0_0_var(--color-navy)] transition-transform hover:-translate-y-0.5 sm:bottom-6 sm:right-6"
    >
      <MessageCircle size={26} aria-hidden />
    </a>
  );
}
