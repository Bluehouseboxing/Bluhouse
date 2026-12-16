import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import { ArrowRight, Check, MapPin, MessageCircle, Minus } from "lucide-react";
import { pageMeta } from "@/lib/seo";
import VideoLoop from "@/components/VideoLoop";
import SectionHeading from "@/components/SectionHeading";
import { PackTable, ProgramCards } from "@/components/Pricing";
import ProgramSelector from "@/components/ProgramSelector";
import BetsFormats from "@/components/BetsFormats";
import Marquee from "@/components/Marquee";
import Stats from "@/components/Stats";
import Faq from "@/components/Faq";
import CtaBand from "@/components/CtaBand";
import TrialBand from "@/components/TrialBand";
import { getCatalog } from "@/lib/catalog";
import {
  ADDRESS_LINE,
  AFORO,
  BETS_SYSTEM,
  COMPETITION,
  DIFFERENTIAL,
  GOLDEN_GLOVES,
  HISTORY,
  INSTAGRAM_URL,
  MAPS_URL,
  PHILOSOPHY,
  PHILOSOPHY_INTRO,
  SITE,
  TEAM,
  buildFaq,
  clip,
  waLink,
} from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Blue House Boxing | Club de boxeo premium en Engativá, Bogotá",
  description:
    "Club premium de boxeo en Engativá, Bogotá. Clases de boxeo, preparación física BETS y boxeo para niños con entrenadores profesionales. Agenda por WhatsApp.",
  path: "/",
  absoluteTitle: true,
});

const TAPE = [
  { program: "Golden Gloves", boxeo: true, fisica: false },
  { program: "BETS", boxeo: false, fisica: true },
  { program: "Emerald Full", boxeo: true, fisica: true },
];

export default async function Home() {
  const { programs, packs } = await getCatalog();
  // El póster del hero es el LCP: se pide de inmediato y con prioridad alta.
  preload("/media/hero-poster.webp", { as: "image", fetchPriority: "high" });

  return (
    <>
      {/* ───────── HERO ───────── */}
      <section className="on-dark cut-b relative flex min-h-[100svh] items-end overflow-hidden bg-ink pt-28 text-white [--cut:4.5rem]">
        {/* Video duotono: el azul de marca multiplica la imagen y unifica la calidad de las tomas. */}
        <VideoLoop
          src="/media/hero.mp4"
          poster="/media/hero-poster.webp"
          className="zoom-slow absolute inset-0 h-full w-full object-cover [filter:grayscale(1)_contrast(1.1)] [object-position:50%_38%]"
        />
        <div aria-hidden className="absolute inset-0 bg-royal/35 mix-blend-multiply" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/25 to-transparent" />

        <div className="rise stagger relative mx-auto w-full max-w-6xl px-4 pb-32 sm:px-6 sm:pb-36">
          <p className="eyebrow is-dark">Club premium de boxeo · Engativá, Bogotá</p>
          <h1 className="font-display mt-3 max-w-4xl text-[5.6rem] font-black uppercase leading-[0.86] sm:text-[8rem] lg:text-[9.5rem]">
            Más que
            <br />
            un club
          </h1>
          <p className="font-display mt-3 max-w-3xl text-3xl font-bold uppercase leading-none tracking-wide text-cyan sm:text-5xl">
            Una forma diferente de vivir el boxeo
          </p>
          <p className="mt-6 max-w-xl text-lg text-blue-50">
            Boxeo, preparación física BETS y programa Kids con entrenadores profesionales, en Engativá. Metodología,
            comunidad y atención personalizada en cada clase.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <a
              href={waLink("Hola, quiero agendar una clase en Blue House Boxing.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-cyan"
            >
              <MessageCircle size={18} aria-hidden /> Agenda tu clase
            </a>
            <Link href="/#encuentra-tu-programa" className="btn btn-ghost">
              Encuentra tu programa <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-2 font-display text-lg font-bold uppercase tracking-widest text-blue-100">
            <li>Desde 2023</li>
            <li>Entrenadores profesionales</li>
            <li>Sesiones de {AFORO.minutos} min</li>
            <li>Grupos de aforo limitado</li>
            <li>Programa BETS</li>
            <li>Kids 6–12 años</li>
          </ul>
        </div>
      </section>

      <Marquee />
      <Stats />

      {/* ───────── CARTELERA DE PROGRAMAS ───────── */}
      <section id="programas" className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28">
        <SectionHeading
          eyebrow="Programas"
          title="Elige cómo quieres entrenar"
          intro="Boxeo, preparación física o ambos. Un programa para cada objetivo, con la misma exigencia y el mismo acompañamiento."
        />
        <ProgramCards programs={programs} />

        <div className="mt-20">
          <h3 className="font-display mb-6 text-4xl font-black uppercase leading-none text-ink sm:text-5xl">
            ¿Prefieres ir a tu ritmo? <span className="text-royal">Entrenamientos sueltos</span>
          </h3>
          <PackTable packs={packs} />
          <p className="mt-6 text-sm text-body">Precios en pesos colombianos. Escríbenos por WhatsApp para confirmar horarios y cupos.</p>
        </div>
      </section>

      {/* ───────── BOXEO: GOLDEN GLOVES Y EQUIPO DE COMPETENCIA ───────── */}
      <section id="boxeo" className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeading
          eyebrow={GOLDEN_GLOVES.kicker}
          title={
            <>
              Golden <span className="text-royal">Gloves</span>
            </>
          }
          intro={GOLDEN_GLOVES.summary}
        />
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="reveal relative mx-auto w-full max-w-xs">
            <div aria-hidden className="absolute -bottom-4 -right-4 h-full w-full bg-royal" />
            <div className="lift relative overflow-hidden border-2 border-ink">
              <VideoLoop {...clip(GOLDEN_GLOVES.video)} label={GOLDEN_GLOVES.videoLabel} className="aspect-[9/16] w-full object-cover" />
            </div>
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-4xl font-black uppercase leading-none text-ink">En las sesiones trabajas</h3>
            <ul className="stagger mt-4 grid grid-cols-1 border-t-2 border-ink sm:grid-cols-2 sm:gap-x-8">
              {GOLDEN_GLOVES.bullets.map((b) => (
                <li key={b} className="reveal flex items-center gap-3 border-b-2 border-ink py-3 text-lg text-body">
                  <Check className="shrink-0 text-royal" aria-hidden /> {b}
                </li>
              ))}
            </ul>
            <h3 className="font-display mt-8 text-2xl font-black uppercase tracking-wider text-ink">Horarios de boxeo</h3>
            <ul className="mt-2 space-y-1 text-lg text-body">
              {GOLDEN_GLOVES.schedule.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <Link href="/horarios" className="btn btn-primary mt-8">
              Ver horario completo <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
        </div>

        <div className="mt-20 grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="on-dark reveal border-2 border-ink bg-ink p-8 text-white shadow-[10px_10px_0_0_var(--color-cyan)] sm:p-10">
            <p className="eyebrow is-dark">{COMPETITION.kicker}</p>
            <h3 className="font-display mt-2 text-5xl font-black uppercase leading-[0.9] sm:text-6xl">{COMPETITION.name}</h3>
            <p className="mt-5 text-lg text-blue-100">{COMPETITION.summary}</p>
            <p className="font-display mt-6 text-xl font-bold uppercase tracking-wider text-cyan">{COMPETITION.schedule.join(" · ")}</p>
            <a
              href={waLink("Hola, quiero información sobre el equipo de competencia de Blue House Boxing.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-cyan mt-8"
            >
              <MessageCircle size={18} aria-hidden /> Preguntar por el equipo
            </a>
          </div>
          <div className="reveal relative mx-auto w-full max-w-xs">
            <div aria-hidden className="absolute -bottom-4 -right-4 h-full w-full bg-cyan" />
            <div className="lift relative overflow-hidden border-2 border-ink">
              <VideoLoop {...clip(COMPETITION.video)} label={COMPETITION.videoLabel} className="aspect-[9/16] w-full object-cover" />
            </div>
          </div>
        </div>
        </div>
      </section>

      {/* ───────── BETS ───────── */}
      <section id="bets" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="reveal relative mx-auto w-full max-w-xs">
            <div aria-hidden className="absolute -bottom-4 -right-4 h-full w-full bg-cyan" />
            <div className="lift relative overflow-hidden border-2 border-ink">
              <VideoLoop
                src="/media/clase.mp4"
                poster="/media/clase-poster.webp"
                label="Clase de entrenamiento en Blue House Boxing"
                className="aspect-[9/16] w-full object-cover [filter:grayscale(1)_contrast(1.1)]"
              />
              <div aria-hidden className="absolute inset-0 bg-royal/60 mix-blend-multiply" />
            </div>
          </div>
          <div className="min-w-0">
            <SectionHeading
              eyebrow="BETS · Desde 2025"
              title={
                <>
                  Blue Elite <span className="text-royal">Training System</span>
                </>
              }
              intro={BETS_SYSTEM.summary}
            />
            <div className="reveal overflow-x-auto border-2 border-ink bg-white">
              <table className="w-full min-w-[22rem] text-left">
                <caption className="bg-ink px-4 py-3 text-left font-display text-xl font-black uppercase tracking-wider text-white">
                  Qué trabaja cada programa
                </caption>
                <thead>
                  <tr className="border-b-2 border-ink text-sm uppercase tracking-widest text-body">
                    <th scope="col" className="px-4 py-3 font-bold">Programa</th>
                    <th scope="col" className="px-4 py-3 font-bold">Boxeo</th>
                    <th scope="col" className="px-4 py-3 font-bold">Preparación física</th>
                  </tr>
                </thead>
                <tbody>
                  {TAPE.map((r) => (
                    <tr key={r.program} className="border-b border-line last:border-0">
                      <th scope="row" className="px-4 py-3 font-display text-2xl font-black uppercase text-ink">{r.program}</th>
                      {[r.boxeo, r.fisica].map((on, i) => (
                        <td key={i} className="px-4 py-3">
                          {on ? <Check className="text-royal" aria-hidden /> : <Minus className="text-line" aria-hidden />}
                          <span className="sr-only">{on ? "Sí" : "No"}</span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Link href="/bets" className="btn btn-primary mt-8">
              Conoce BETS <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
        </div>

        <div className="mt-20">
          <h3 className="font-display mb-3 text-4xl font-black uppercase leading-none text-ink sm:text-5xl">
            Tres formatos, <span className="text-royal">un sistema</span>
          </h3>
          <p className="mb-8 max-w-3xl text-lg text-body">{BETS_SYSTEM.note}</p>
          <BetsFormats />
        </div>
      </section>

      {/* ───────── TEST ───────── */}
      <section id="encuentra-tu-programa" className="cut-tb relative bg-white py-32 text-ink [--cut:3.5rem]">
        <div aria-hidden className="absolute inset-y-0 right-0 hidden w-1/3 bg-royal [clip-path:polygon(40%_0,100%_0,100%_100%,0_100%)] lg:block" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            eyebrow="Tu programa ideal"
            align="center"
            title="3 preguntas, 1 recomendación"
            intro="Cuéntanos qué buscas y te decimos por dónde empezar. Sin registros ni formularios."
          />
          <ProgramSelector programs={programs} />
        </div>
      </section>

      {/* ───────── FILOSOFÍA ───────── */}
      <section className="on-dark cut-tb tape bg-ink py-32 text-white [--cut:3.5rem]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading tone="dark" eyebrow="Nuestra filosofía" title="No somos un gimnasio más" intro={PHILOSOPHY_INTRO} />
          <ul className="stagger border-t-2 border-white/30">
            {PHILOSOPHY.map((p) => (
              <li key={p.title} className="reveal grid grid-cols-1 items-baseline gap-2 border-b-2 border-white/30 py-5 md:grid-cols-[1.1fr_1fr] md:gap-8">
                <h3 className="font-display text-5xl font-black uppercase leading-none sm:text-7xl">{p.title}</h3>
                <p className="text-lg text-blue-100">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────── COMUNIDAD ───────── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeading eyebrow="Comunidad" title="Un grupo que te empuja" intro="Acompañamiento, motivación y gente que celebra cada avance contigo." />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[1fr_1fr_0.8fr]">
          {[
            { src: "/img/comunidad-dia.webp", alt: "Grupo de alumnos de Blue House Boxing con vendas de colores" },
            { src: "/img/comunidad-noche.webp", alt: "Alumnos de Blue House Boxing posando juntos después de entrenar" },
          ].map((ph, i) => (
            <div key={ph.src} className={`reveal relative ${i === 1 ? "md:mt-12" : ""}`}>
              <div aria-hidden className="absolute -bottom-3 -right-3 h-full w-full bg-ink" />
              <div className="lift relative aspect-[3/4] overflow-hidden border-2 border-ink bg-ink">
                <Image src={ph.src} alt={ph.alt} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover object-top" />
              </div>
            </div>
          ))}
          <div className="reveal flex flex-col justify-end gap-4">
            <p className="font-display text-4xl font-black uppercase leading-none text-ink">Cada alumno, su color</p>
            <p className="text-body">Las vendas de colores se ven en cada clase: cada persona entrena con las suyas.</p>
          </div>
        </div>
      </section>

      {/* ───────── KIDS ───────── */}
      <section className="on-dark cut-tb bg-royal py-32 text-white [--cut:3.5rem]">
        <div className="mx-auto grid grid-cols-1 max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div className="order-2 lg:order-1">
            <SectionHeading
              tone="royal"
              eyebrow="Kids"
              title="Boxeo para niños y niñas de 6 a 12"
              intro="El boxeo también es para los más pequeños: disciplina, coordinación y confianza desde temprano."
            />
            <Link href="/boxeo-para-ninos" className="btn btn-white">
              Ver programa Kids <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
          <div className="reveal relative order-1 mx-auto w-full max-w-xs lg:order-2">
            <div aria-hidden className="absolute -bottom-4 -left-4 h-full w-full bg-ink" />
            <div className="lift relative overflow-hidden border-2 border-white">
              <VideoLoop
                src="/media/kids.mp4"
                poster="/media/kids-poster.webp"
                label="Niños entrenando boxeo en Blue House Boxing"
                className="aspect-[9/16] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ───────── HISTORIA ───────── */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <SectionHeading
            eyebrow="Desde el 28 de agosto de 2023"
            title={
              <>
                Nacimos para <span className="text-royal">transformar</span> la manera de entrenar
              </>
            }
          />
          <div className="space-y-5 text-lg text-body">
            {HISTORY.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p>{DIFFERENTIAL}</p>
          </div>
        </div>
        <div className="reveal relative mx-auto w-full max-w-sm">
          <div aria-hidden className="absolute -bottom-4 -right-4 h-full w-full bg-ink" />
          <div className="lift relative aspect-[3/4] overflow-hidden border-2 border-ink bg-ink">
            <Image
              src="/img/gym.webp"
              alt="Salón de boxeo de Blue House: sacos, escalera de agilidad y el ring al fondo"
              fill
              sizes="(min-width:1024px) 35vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
        </div>
      </section>

      {/* ───────── EQUIPO ───────── */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 sm:pb-28">
        <SectionHeading eyebrow="El equipo" title="Las personas detrás del club" />
        <ul className="stagger border-t-2 border-ink">
          {TEAM.map((m) => (
            <li key={m.name} className="reveal grid grid-cols-1 items-baseline gap-1 border-b-2 border-ink py-5 md:grid-cols-[1.2fr_1fr_1fr] md:gap-8">
              <h3 className="font-display text-5xl font-black uppercase leading-none text-ink sm:text-6xl">{m.name}</h3>
              <p className="font-display text-xl font-bold uppercase tracking-wider text-royal">{m.role}</p>
              <p className="text-body">{m.note}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* ───────── UBICACIÓN ───────── */}
      <section className="on-dark cut-tb tape bg-mat py-32 text-white [--cut:3.5rem]">
        <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 sm:px-6 md:grid-cols-[auto_1fr_1fr]">
          <div className="ladder hidden h-72 md:block" aria-hidden />
          <div>
            <p className="eyebrow is-dark">Visítanos</p>
            <h2 className="font-display mt-2 text-6xl font-black uppercase leading-[0.9] sm:text-7xl">Ven a conocer el club</h2>
            <address className="mt-6 not-italic">
              <p className="flex items-start gap-3 text-xl">
                <MapPin className="mt-1 shrink-0 text-cyan" size={22} aria-hidden /> {ADDRESS_LINE}
              </p>
              <p className="mt-3 text-blue-100">Horarios y cupos: te los confirmamos por WhatsApp para que llegues sin sorpresas.</p>
              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-cyan">
                  Cómo llegar
                </a>
                <a href={waLink()} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                  <MessageCircle size={18} aria-hidden /> {SITE.phoneDisplay}
                </a>
              </div>
              <p className="mt-6 text-blue-100">
                Síguenos en{" "}
                <a className="font-bold text-white underline decoration-cyan underline-offset-4" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                  @{SITE.instagram}
                </a>
              </p>
            </address>
          </div>
          <div className="reveal relative min-h-72 overflow-hidden border-2 border-white/80">
            <Image src="/img/sede.webp" alt="" fill sizes="(min-width:768px) 40vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      {/* ───────── FAQ ───────── */}
      <section className="mx-auto max-w-3xl px-4 pb-24 pt-10 sm:px-6">
        <SectionHeading eyebrow="Preguntas frecuentes" title="Lo que todos preguntan" />
        <Faq withSchema items={buildFaq(programs, packs)} />
      </section>

      <TrialBand />
      <CtaBand />
    </>
  );
}
