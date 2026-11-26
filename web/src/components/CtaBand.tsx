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
    <section className="on-royal cut-t relative bg-royal text-white [--cut:3.5rem]">
      <div aria-hidden className="absolute inset-y-0 left-0 hidden w-1/4 bg-navy [clip-path:polygon(0_0,100%_0,60%_100%,0_100%)] md:block" />
      <div className="vendas absolute inset-x-0 bottom-0" aria-hidden />
      <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-4 pb-16 pt-28 sm:px-6 md:flex-row md:items-center">
        <div>
          <h2 className="font-display text-[3.1rem] font-black uppercase leading-[0.9] [overflow-wrap:anywhere] min-[400px]:text-6xl sm:text-8xl">{title}</h2>
          <p className="mt-4 max-w-xl text-lg text-blue-50">{text}</p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row md:flex-col lg:flex-row">
          <a href={waLink(message)} target="_blank" rel="noopener noreferrer" className="btn btn-white">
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
