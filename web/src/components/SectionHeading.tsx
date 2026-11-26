interface Props {
  round: string;
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2";
}

// Cada sección es un "round": ROUND 01 · PROGRAMAS.
export default function SectionHeading({ round, eyebrow, title, intro, align = "left", as: Tag = "h2" }: Props) {
  return (
    <div className={`reveal mb-10 ${align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      <p className="round-tag">
        Round {round} · {eyebrow}
      </p>
      <Tag className="font-display mt-3 text-4xl font-extrabold uppercase leading-[1.02] tracking-tight text-white sm:text-5xl">
        {title}
      </Tag>
      {intro && <p className="mt-4 text-base text-slate-300 sm:text-lg">{intro}</p>}
    </div>
  );
}
