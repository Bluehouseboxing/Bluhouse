import LeadForm from "./LeadForm";

/** Banda azul con el formulario "Agenda tu clase de prueba" (crea un lead en el CRM del club). */
export default function TrialBand({ id = "prueba" }: { id?: string }) {
  return (
    <section id={id} className="on-dark bg-navy text-white" aria-labelledby={`${id}-title`}>
      <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 py-20 sm:px-6 md:grid-cols-2">
        <div>
          <p className="eyebrow is-dark">Primera vez</p>
          <h2 id={`${id}-title`} className="font-display mt-2 text-6xl font-black uppercase leading-[0.9]">Agenda tu clase de prueba</h2>
          <p className="mt-5 max-w-md text-lg text-blue-100">
            Déjanos tu nombre y tu celular. Te escribimos por WhatsApp para elegir juntos el programa y el horario.
          </p>
        </div>
        <LeadForm />
      </div>
    </section>
  );
}
