import VideoLoop from "./VideoLoop";
import { BETS_SYSTEM, clip } from "@/lib/site";

// Los tres formatos de BETS (Force, Titan, Fusion), cada uno con su clip. Se usa en la portada y en /bets.
export default function BetsFormats() {
  return (
    <ul className="stagger grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-6">
      {BETS_SYSTEM.formats.map((f) => (
        <li key={f.name} className="reveal relative">
          <div aria-hidden className="absolute -bottom-3 -right-3 h-full w-full bg-ink" />
          <article className="lift relative flex h-full flex-col border-2 border-ink bg-white">
            <VideoLoop {...clip(f.video)} label={f.videoLabel} className="aspect-[3/4] w-full object-cover" />
            <div className="border-t-2 border-ink p-5">
              <h3 className="font-display text-5xl font-black uppercase leading-none text-ink">{f.name}</h3>
              <p className="font-display mt-1 text-lg font-bold uppercase tracking-wider text-royal">{f.focus}</p>
              <p className="mt-3 text-body">{f.text}</p>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
