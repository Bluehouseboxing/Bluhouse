import { Plus } from "lucide-react";
import JsonLd from "./JsonLd";
import { FAQ } from "@/lib/site";

export default function Faq() {
  return (
    <>
      <div className="divide-y divide-white/10 rounded-2xl border border-white/10">
        {FAQ.map((item) => (
          <details key={item.q} className="group px-5 py-1 sm:px-6">
            <summary className="flex items-center justify-between gap-4 py-4 font-display text-xl font-bold uppercase tracking-wide text-white">
              {item.q}
              <Plus size={20} className="shrink-0 text-cyan transition-transform group-open:rotate-45" aria-hidden />
            </summary>
            <p className="pb-5 text-slate-300">{item.a}</p>
          </details>
        ))}
      </div>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({
            "@type": "Question",
            name: f.q,
            acceptedAnswer: { "@type": "Answer", text: f.a },
          })),
        }}
      />
    </>
  );
}
