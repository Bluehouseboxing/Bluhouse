import { MessageCircle } from "lucide-react";
import { waLink } from "@/lib/site";

export default function FloatingWhatsApp() {
  return (
    <a
      href={waLink("Hola, quiero agendar una clase en Blue House Boxing.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      className="fixed bottom-4 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_10px_30px_-6px_rgba(37,211,102,0.6)] transition-transform hover:scale-105 sm:bottom-6 sm:right-6"
    >
      <MessageCircle size={26} aria-hidden />
    </a>
  );
}
