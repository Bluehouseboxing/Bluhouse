import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import PageHeader from "@/components/PageHeader";
import CtaBand from "@/components/CtaBand";
import { PRODUCTS, cop, waLink, type ProductCategory } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Tienda: guantes, vendas y uniforme del club",
  description:
    "Artículos de boxeo en Blue House Boxing, Engativá: guantes de 8 a 16 oz, guantes para niños, vendas, bucales, cascos y el uniforme del club. Pregunta precio por WhatsApp.",
  path: "/tienda",
});

const CATEGORIES: ProductCategory[] = ["Implementos de boxeo", "Bebidas"];
const OTHER = "Hola, busco un artículo de boxeo que no veo en la tienda del sitio.";

export default function TiendaPage() {
  return (
    <>
      <PageHeader
        eyebrow="Tienda"
        title="Todo para entrenar está en el club"
        intro="Guantes, vendas, protectores, el uniforme oficial y bebidas, en la sede. Pregunta por cualquier artículo y te respondemos con precio y disponibilidad."
      >
        <a href={waLink(OTHER)} target="_blank" rel="noopener noreferrer" className="btn btn-cyan">
          <MessageCircle size={18} aria-hidden /> ¿Buscas otra cosa?
        </a>
      </PageHeader>

      {CATEGORIES.map((cat) => (
        <section key={cat} className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
          <h2 className="font-display mb-6 text-5xl font-black uppercase leading-none text-ink">{cat}</h2>
          <ul className="stagger grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.filter((p) => p.category === cat).map((p) => (
              <li key={p.name} className="reveal flex flex-col justify-between gap-5 border-2 border-ink bg-white p-5">
                <div>
                  <h3 className="font-display text-3xl font-black uppercase leading-none text-ink">{p.name}</h3>
                  {p.price ? (
                    <p className="font-display mt-2 text-4xl font-black text-royal">{cop(p.price)}</p>
                  ) : (
                    <p className="mt-2 text-sm font-bold uppercase tracking-[0.15em] text-body">Precio por WhatsApp</p>
                  )}
                </div>
                <a
                  href={waLink(`Hola, quiero saber el precio y la disponibilidad de: ${p.name}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Preguntar por ${p.name} por WhatsApp`}
                  className="btn btn-primary !min-h-11 self-start !px-4 !py-2 !text-base"
                >
                  <MessageCircle size={16} aria-hidden /> Preguntar
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <CtaBand title="¿Buscas otra cosa?" text="Escríbenos y te decimos si lo tenemos en el club o te lo conseguimos." message={OTHER} />
    </>
  );
}
