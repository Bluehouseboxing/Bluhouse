import { ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { waLink } from "@/lib/site";

interface Props {
  title?: string;
  text?: string;
  message?: string;
}

export default function CtaBand({
  title = "Tu primer round empieza hoy",
  text = "Escríbenos, cuéntanos tu objetivo y te recomendamos el programa ideal.",
  message = "Hola, quiero empezar a entrenar en Blue House Boxing.",
}: Props) {
  return (
    <section className="relative overflow-hidden bg-royal">
      <div
        aria-hidden
        className="absolute inset-0 opacity-30"
        style={{ background: "radial-gradient(60% 120% at 80% 0%, #019eff 0%, transparent 60%)" }}
      />
      <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-14 sm:px-6 md:flex-row md:items-center">
        <div>
          <h2 className="font-display text-4xl font-extrabold uppercase leading-none text-white sm:text-5xl">{title}</h2>
          <p className="mt-3 max-w-xl text-blue-100">{text}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a href={waLink(message)} target="_blank" rel="noopener noreferrer" className="btn bg-white text-navy hover:bg-ice">
            <MessageCircle size={18} aria-hidden /> Escribir por WhatsApp
          </a>
          <Link href="/precios" className="btn btn-ghost">
            Ver precios <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
