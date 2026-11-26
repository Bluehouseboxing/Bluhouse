import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { ADDRESS_LINE, SITE, waLink } from "@/lib/site";
import PageHeader from "@/components/PageHeader";

export const metadata: Metadata = pageMeta({
  title: "Política de tratamiento de datos personales",
  description: "Cómo Blue House Boxing trata tus datos personales (Ley 1581 de 2012): qué recogemos, para qué y cómo ejercer tus derechos.",
  path: "/privacidad",
});

// BORRADOR basado en la Ley 1581 de 2012 y el Decreto 1377 de 2013. Debe revisarlo un asesor legal del club antes de
// publicar (en especial: razón social/NIT del responsable, tiempo de conservación y canal formal de reclamos).
const UPDATED = "26 de noviembre de 2026";

export default function PrivacidadPage() {
  const h2 = "font-display mt-12 text-4xl font-black uppercase leading-none text-navy";
  return (
    <>
      <PageHeader eyebrow="Privacidad" title="Tus datos, claros y a salvo" intro={`Última actualización: ${UPDATED}.`} />
      <article className="mx-auto max-w-3xl px-4 pb-24 pt-4 text-lg leading-relaxed text-body sm:px-6">
        <h2 className={h2}>Quién es el responsable</h2>
        <p className="mt-4">
          {SITE.name}, ubicado en {ADDRESS_LINE}. Puedes contactarnos por WhatsApp al{" "}
          <a className="font-bold text-navy underline underline-offset-4" href={waLink("Hola, tengo una consulta sobre mis datos personales.")} target="_blank" rel="noopener noreferrer">{SITE.phoneDisplay}</a>.
        </p>

        <h2 className={h2}>Qué datos recogemos</h2>
        <p className="mt-4">
          Si usas el formulario “Agenda tu clase de prueba” recogemos tu <strong>nombre</strong>, tu <strong>número de celular</strong> y el programa que te interesa. No pedimos documentos de identidad ni datos de pago en este sitio.
        </p>

        <h2 className={h2}>Para qué los usamos</h2>
        <ul className="mt-4 list-disc space-y-2 pl-6">
          <li>Contactarte por WhatsApp o llamada para agendar tu clase de prueba y orientarte sobre programas y horarios.</li>
          <li>Hacer seguimiento a tu solicitud dentro del club.</li>
        </ul>
        <p className="mt-4">No vendemos ni cedemos tus datos a terceros para publicidad.</p>

        <h2 className={h2}>Tu autorización</h2>
        <p className="mt-4">
          Solo tratamos tus datos si marcas la casilla de autorización del formulario. Guardamos la fecha y hora en que la diste. Puedes retirarla en cualquier momento.
        </p>

        <h2 className={h2}>Tus derechos</h2>
        <p className="mt-4">Como titular puedes, en cualquier momento:</p>
        <ul className="mt-2 list-disc space-y-2 pl-6">
          <li>Conocer, actualizar y rectificar tus datos.</li>
          <li>Pedir prueba de la autorización que diste.</li>
          <li>Saber cómo se han usado tus datos.</li>
          <li>Revocar la autorización y pedir que eliminemos tus datos.</li>
          <li>Presentar quejas ante la Superintendencia de Industria y Comercio.</li>
        </ul>
        <p className="mt-4">Escríbenos por WhatsApp y atendemos tu solicitud.</p>

        <h2 className={h2}>Cuánto tiempo los guardamos</h2>
        <p className="mt-4">
          Mientras tu solicitud esté activa y por un máximo de 12 meses sin que te inscribas ni nos escribas. Pasado ese tiempo los eliminamos.
        </p>

        <h2 className={h2}>Cookies y analítica</h2>
        <p className="mt-4">Este sitio no usa cookies de seguimiento ni publicidad. Solo se usan datos técnicos necesarios para que la página funcione.</p>

        <h2 className={h2}>Menores de edad</h2>
        <p className="mt-4">
          El programa Kids es para niños y niñas de 6 a 12 años. Los datos de un menor solo los tratamos con la autorización de su madre, padre o representante legal, y las fotos o videos del club en que aparezcan menores se publican únicamente con ella.
        </p>
      </article>
    </>
  );
}
