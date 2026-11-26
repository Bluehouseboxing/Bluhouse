import { Plus } from "lucide-react";
import JsonLd from "./JsonLd";
import { FAQ } from "@/lib/site";

type FaqItem = { readonly q: string; readonly a: string };

export default function Faq({ withSchema = false, items = FAQ }: { withSchema?: boolean; items?: readonly FaqItem[] }) {
  return (
    <>
      <div className="border-t-2 border-navy">
        {items.map((item) => (
          <details key={item.q} className="group border-b-2 border-navy">
            <summary className="flex min-h-14 items-center justify-between gap-4 py-4 font-display text-2xl font-black uppercase leading-tight text-navy">
              {item.q}
              <Plus size={26} className="shrink-0 text-royal transition-transform group-open:rotate-45" aria-hidden />
            </summary>
            <p className="max-w-2xl pb-6 text-lg text-body">{item.a}</p>
          </details>
        ))}
      </div>
      {withSchema && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }}
        />
      )}
    </>
  );
}
