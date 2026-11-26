// Franja azul con corte diagonal que abre cada subpágina (el mismo recurso del póster del club).
export default function PageHeader({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="on-dark cut-b relative bg-navy pt-32 text-white [--cut:3.5rem]">
      <div aria-hidden className="absolute inset-y-0 right-0 hidden w-1/3 bg-royal [clip-path:polygon(35%_0,100%_0,100%_100%,0_100%)] md:block" />
      <div className="relative mx-auto max-w-6xl px-4 pb-28 sm:px-6">
        <p className="eyebrow is-dark">{eyebrow}</p>
        <h1 className="font-display mt-2 max-w-4xl text-[3.1rem] font-black uppercase leading-[0.9] [overflow-wrap:anywhere] min-[400px]:text-6xl sm:text-8xl">{title}</h1>
        {intro && <p className="mt-6 max-w-2xl text-lg text-blue-100">{intro}</p>}
        {children && <div className="mt-8 flex flex-col gap-4 sm:flex-row">{children}</div>}
      </div>
    </section>
  );
}
