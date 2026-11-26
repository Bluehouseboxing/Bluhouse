import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import JsonLd from "@/components/JsonLd";
import { INSTAGRAM_URL, SITE, type Program } from "@/lib/site";
import { getCatalog } from "@/lib/catalog";

// Titulares: Big Shoulders (rótulo industrial de cartelera). Texto: Archivo.
// Big Shoulders (OFL) como fuentes estáticas (src/app/fonts). El peso 900 ("Black") tiene los contadores de M, N, U y A
// reducidos a ranuras casi cerradas: en titulares gigantes se leía como letras "cortadas" por dentro. Se sirve la
// instancia ExtraBold (800) también como 900, así todo `font-black` del sitio conserva la fuerza del cartel pero con
// las letras abiertas y legibles. Estáticas (no variables) para que ningún navegador tenga que interpolar ejes.
const display = localFont({
  src: [
    { path: "./fonts/BigShoulders-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/BigShoulders-800.woff2", weight: "800 900", style: "normal" },
  ],
  variable: "--font-bs",
  display: "swap",
  fallback: ["Arial Narrow", "Impact", "sans-serif"],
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
  icons: { icon: "/brand/mark.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0e1264",
  width: "device-width",
  initialScale: 1,
};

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
  sameAs: [INSTAGRAM_URL],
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
    <html lang="es-CO" className={`${display.variable} ${body.variable}`}>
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
        <aside aria-label="Contacto rápido"><FloatingWhatsApp /></aside>
        <JsonLd data={buildGymJsonLd(programs)} />
      </body>
    </html>
  );
}
