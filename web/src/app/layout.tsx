import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FloatingWhatsApp from "@/components/FloatingWhatsApp";
import JsonLd from "@/components/JsonLd";
import { INSTAGRAM_URL, PROGRAMS, SITE } from "@/lib/site";

const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-bc",
  display: "swap",
});
const body = Barlow({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-b",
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
  keywords: [
    "boxeo Bogotá",
    "clases de boxeo Bogotá",
    "boxeo Engativá",
    "gimnasio de boxeo Bogotá",
    "boxeo para niños Bogotá",
    "preparación física Bogotá",
    "BETS Blue Elite Training System",
  ],
  openGraph: {
    type: "website",
    locale: "es_CO",
    siteName: SITE.name,
    title: "Blue House Boxing | Más que un club, una forma diferente de vivir el boxeo",
    description: DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { "max-image-preview": "large", "max-snippet": -1 } },
  icons: { icon: "/brand/mark.svg" },
};

export const viewport: Viewport = {
  themeColor: "#04061a",
  width: "device-width",
  initialScale: 1,
};

const gymJsonLd = {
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
  priceRange: "$41.000 - $389.000",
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
    itemListElement: PROGRAMS.map((p) => ({
      "@type": "Offer",
      price: p.price,
      priceCurrency: "COP",
      itemOffered: { "@type": "Service", name: `${p.name} — ${p.focus}` },
    })),
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO" className={`${display.variable} ${body.variable}`}>
      <body>
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-cyan focus:px-4 focus:py-2 focus:text-ink"
        >
          Saltar al contenido
        </a>
        <Header />
        <main id="contenido">{children}</main>
        <Footer />
        <FloatingWhatsApp />
        <JsonLd data={gymJsonLd} />
      </body>
    </html>
  );
}
