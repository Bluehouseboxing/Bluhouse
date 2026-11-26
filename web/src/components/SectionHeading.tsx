interface Props {
  /** Se conserva por compatibilidad: las secciones ya no se numeran (no son una secuencia real). */
  round?: string;
  eyebrow: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  align?: "left" | "center";
  as?: "h1" | "h2";
  tone?: "light" | "dark" | "royal";
}

export default function SectionHeading({ eyebrow, title, intro, align = "left", as: Tag = "h2", tone = "light" }: Props) {
  const royal = tone === "royal";
  const dark = tone === "dark" || royal;
  return (
    <div className={`reveal mb-10 ${align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-3xl"}`}>
      <p className={`eyebrow ${royal ? "!text-white" : dark ? "is-dark" : ""}`}>{eyebrow}</p>
      <Tag
        className={`font-display mt-2 text-5xl font-black uppercase leading-[0.92] sm:text-7xl ${dark ? "text-white" : "text-navy"}`}
      >
        {title}
      </Tag>
      {intro && <p className={`mt-5 text-lg ${royal ? "text-blue-50" : dark ? "text-blue-100" : "text-body"}`}>{intro}</p>}
    </div>
  );
}
