// Cinta de marca que corre bajo el hero (decorativa: oculta a lectores de pantalla).
// Se pausa con "reducir movimiento", con el botón "Pausar animaciones" y al pasar el cursor.
const ITEMS = ["Dream", "Train", "Fight", "Golden Gloves", "BETS", "Kids", "Equipo de competencia", "Engativá · Bogotá"];

function Row({ id }: { id: string }) {
  return (
    <>
      {ITEMS.map((t) => (
        <span key={`${id}-${t}`} className="flex items-center gap-5 pr-5">
          {t}
          <span className="text-cyan">·</span>
        </span>
      ))}
    </>
  );
}

export default function Marquee() {
  return (
    <div aria-hidden className="marquee bg-royal py-3 font-display text-2xl font-black uppercase tracking-wider text-white">
      <div className="marquee-track">
        <Row id="a" />
        <Row id="b" />
      </div>
    </div>
  );
}
