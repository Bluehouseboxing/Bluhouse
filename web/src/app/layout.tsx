import type { Metadata, Viewport } from "next";
import { Archivo, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FloatingSocial from "@/components/FloatingSocial";
import JsonLd from "@/components/JsonLd";
import { FACEBOOK_URL, INSTAGRAM_URL, SITE, type Program } from "@/lib/site";
import { getCatalog } from "@/lib/catalog";

// Titulares: Big Shoulders (rótulo industrial de cartelera). Texto: Archivo.
// Barlow Condensed: la tipografía oficial de la marca (la misma del ERP). Antes se usaba Big Shoulders, cuyas M y N
// tienen los huecos interiores como ranuras finas y asimétricas (en el titular gigante parecían letras "cortadas"
// por dentro). Barlow Condensed es igual de cartelera pero con letras limpias y legibles en cualquier peso.
const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-bs",
  display: "swap",
});
const body = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ar",
  display: "swap",
});

const DESCRIPTION =
  "Club premium de boxeo en Engativá, Bogotá. Clases de boxeo, preparación física BETS y boxeo para niños con entrenadores profesionales. Agenda por WhatsApp.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "Blue House Boxing | Club de boxeo premium en Engativá, Bogotá",
    template: "%s | Blue House Boxing",
  },
  description: DESCRIPTION,
  applicationName: SITE.name,
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: SITE.name,
    title: "Blue House Boxing | Más que un club, una forma diferente de vivir el boxeo",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  icons: { icon: "/brand/favicon.svg", apple: "/brand/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#0b0b10",
  width: "device-width",
  initialScale: 1,
};

// Horario del club (primera y última sesión de cada franja), para Google: ver OPENING_HOURS en lib/site.ts.
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const OPENING_HOURS_LD = [
  { "@type": "OpeningHoursSpecification", dayOfWeek: WEEKDAYS, opens: "06:00", closes: "09:00" },
  { "@type": "OpeningHoursSpecification", dayOfWeek: WEEKDAYS, opens: "16:50", closes: "20:30" },
  { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday", "Sunday"], opens: "07:20", closes: "11:00" },
];

function buildGymJsonLd(programs: Program[]) {
  return {
  "@context": "https://schema.org",
  "@type": "ExerciseGym",
  "@id": `${SITE.url}/#gym`,
  name: SITE.name,
  url: SITE.url,
  slogan: SITE.tagline,
  description: DESCRIPTION,
  telephone: `+${SITE.whatsapp}`,
  image: [`${SITE.url}/img/sede.webp`, `${SITE.url}/img/comunidad-dia.webp`],
  logo: `${SITE.url}/brand/logo.svg`,
  foundingDate: SITE.foundingDate,
  currenciesAccepted: "COP",
  address: {
    "@type": "PostalAddress",
    streetAddress: SITE.address.street,
    addressLocality: SITE.address.city,
    addressRegion: SITE.address.region,
    addressCountry: SITE.address.country,
  },
  areaServed: [{ "@type": "AdministrativeArea", name: "Engativá, Bogotá" }],
  openingHoursSpecification: OPENING_HOURS_LD,
  sameAs: [INSTAGRAM_URL, FACEBOOK_URL],
  founder: [
    { "@type": "Person", name: "Julián García" },
    { "@type": "Person", name: "Henry Acero" },
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Programas de entrenamiento",
    itemListElement: programs.map((p) => ({
      "@type": "Offer",
      price: p.price,
      priceCurrency: "COP",
      itemOffered: { "@type": "Service", name: `${p.name} — ${p.focus}` },
    })),
  },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { programs } = await getCatalog();
  return (
    <html
      lang="es-CO"
      className={`${display.variable} ${body.variable}`}
      // Extensiones del navegador agregan atributos a <html> antes de que cargue React (p. ej. vq-enabled);
      // solo silencia la diferencia en este elemento, no en sus hijos.
      suppressHydrationWarning
    >
      <body>
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-cyan focus:px-4 focus:py-2 focus:text-ink focus:font-bold"
        >
          Saltar al contenido
        </a>
        <Header />
        <main id="contenido" tabIndex={-1} className="outline-none">{children}</main>
        <Footer />
        <aside aria-label="Contacto rápido"><FloatingSocial /></aside>
        <JsonLd data={buildGymJsonLd(programs)} />
      </body>
    </html>
  );
}
