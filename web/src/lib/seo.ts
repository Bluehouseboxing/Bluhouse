import type { Metadata } from "next";
import { SITE } from "./site";

interface PageMeta {
  title: string;
  description: string;
  path: string;
  /** true para la home: usa el título completo sin la plantilla "| Blue House Boxing". */
  absoluteTitle?: boolean;
}

// Cada página define su propio canonical, Open Graph y Twitter (antes heredaban los de la home).
export function pageMeta({ title, description, path, absoluteTitle }: PageMeta): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "es_CO",
      siteName: SITE.name,
      title: fullTitle,
      description,
      url: path,
      // Al definir openGraph por página se pierde la imagen heredada del archivo opengraph-image: se declara aquí.
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: `${SITE.name} · Club premium de boxeo en Engativá, Bogotá` }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: ["/opengraph-image"] },
  };
}
