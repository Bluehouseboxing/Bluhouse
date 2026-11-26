import Image from "next/image";
import Link from "next/link";
import { preload } from "react-dom";
import { ArrowRight, MapPin, MessageCircle } from "lucide-react";
import VideoLoop from "@/components/VideoLoop";
import SectionHeading from "@/components/SectionHeading";
import { PackTable, ProgramCards } from "@/components/Pricing";
import ProgramSelector from "@/components/ProgramSelector";
import Faq from "@/components/Faq";
import CtaBand from "@/components/CtaBand";
import { ADDRESS_LINE, INSTAGRAM_URL, MAPS_URL, PHILOSOPHY, SITE, TEAM, waLink } from "@/lib/site";

const WORDS = ["Disciplina", "Trabajo inteligente", "Resultados", "Pasión", "Comunidad", "Exclusividad"];

export default function Home() {
  // El póster del hero es el LCP: lo pedimos de inmediato y con prioridad alta.
  preload("/media/hero-poster.webp", { as: "image", fetchPriority: "high" });

  return (
    <>
      {/* ───────── HERO ───────── */}
      <section className="relative flex min-h-[100svh] items-end overflow-hidden pt-16">
        <VideoLoop src="/media/hero.mp4" poster="/media/hero-poster.webp" className="absolute inset-0 h-full w-full object-cover" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-ink via-ink/60 to-ink/30" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-ink/80 via-transparent to-transparent" />

        <div className="relative mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
          <p className="round-tag">Club premium de boxeo · Engativá, Bogotá</p>
          <h1 className="font-display mt-4 max-w-4xl text-[3.4rem] font-extrabold uppercase leading-[0.95] tracking-tight text-white sm:text-7xl lg:text-[6.5rem]">
            Más que un club,
            <br />
            una forma <span className="text-shine">diferente</span> de vivir el boxeo
          </h1>
          <p className="mt-6 max-w-xl text-lg text-slate-200">
            Clases de boxeo, preparación física BETS y programa Kids con entrenadores profesionales.
            Metodología, comunidad y una experiencia que no encuentras en otro lado.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href={waLink("Hola, quiero agendar una clase en Blue House Boxing.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary"
            >
              <MessageCircle size={18} aria-hidden /> Agenda tu clase
            </a>
            <Link href="/#encuentra-tu-programa" className="btn btn-ghost">
              Encuentra tu programa <ArrowRight size={18} aria-hidden />
            </Link>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm font-semibold uppercase tracking-widest text-slate-300">
            <li>Desde 2023</li>
            <li>Entrenadores profesionales</li>
            <li>Programa BETS</li>
            <li>Kids 6–12 años</li>
          </ul>
        </div>
      </section>

      {/* ───────── MARQUEE ───────── */}
      <div className="overflow-hidden border-y border-white/10 bg-royal py-3" aria-hidden>
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <div key={k} className="flex shrink-0 items-center">
              {WORDS.map((w) => (
                <span key={`${k}-${w}`} className="font-display flex items-center text-2xl font-extrabold uppercase tracking-wider text-white">
                  <span className="px-8">{w}</span>
                  <span className="text-cyan">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ───────── ROUND 01 · PROGRAMAS ───────── */}
      <section id="programas" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeading
          round="01"
          eyebrow="Programas"
          title="Elige cómo quieres entrenar"
          intro="Boxeo, preparación física o ambos. Un programa para cada objetivo, con la misma exigencia y el mismo acompañamiento."
        />
        <ProgramCards />

        <div className="mt-16">
          <h3 className="font-display mb-5 text-3xl font-extrabold uppercase text-white">
            ¿Prefieres ir a tu ritmo? <span className="text-cyan">Entrenamientos sueltos</span>
          </h3>
          <PackTable />
          <p className="mt-4 text-sm text-slate-400">
            Precios en pesos colombianos. Escríbenos por WhatsApp para confirmar horarios y cupos.
          </p>
        </div>
      </section>

      {/* ───────── ROUND 02 · TEST ───────── */}
      <section id="encuentra-tu-programa" className="relative overflow-hidden bg-ink-2 py-20 sm:py-28">
        <div aria-hidden className="absolute -right-40 top-0 h-96 w-96 rounded-full bg-royal/30 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            round="02"
            eyebrow="Tu programa ideal"
            align="center"
            title="3 preguntas, 1 recomendación"
            intro="Cuéntanos qué buscas y te decimos por dónde empezar. Sin registros ni formularios."
          />
          <ProgramSelector />
        </div>
      </section>

      {/* ───────── ROUND 03 · BETS ───────── */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2">
        <div className="reveal relative overflow-hidden rounded-3xl border border-white/10">
          <VideoLoop
            src="/media/clase.mp4"
            poster="/media/clase-poster.webp"
            label="Clase de entrenamiento en Blue House Boxing"
            className="aspect-video w-full object-cover lg:aspect-[4/5]"
          />
          <span className="absolute left-4 top-4 rounded-full bg-ink/80 px-3 py-1 font-display text-xs font-bold uppercase tracking-widest text-cyan">
            Desde 2025
          </span>
        </div>
        <div>
          <SectionHeading
            round="03"
            eyebrow="BETS"
            title={
              <>
                Blue Elite <span className="text-cyan">Training System</span>
              </>
            }
            intro="Un programa desarrollado por los entrenadores profesionales Julián García y Alejandro Mosquera. Una metodología organizada, dirigida e inteligente, enfocada en tu progreso individual y en resultados."
          />
          <ul className="mb-8 space-y-3 text-slate-300">
            {["Entrenamiento organizado y progresivo", "Dirigido por entrenadores profesionales", "Pensado para tu evolución individual"].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-cyan" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
          <Link href="/bets" className="btn btn-primary">
            Conoce BETS <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
      </section>

      {/* ───────── ROUND 04 · COMUNIDAD / FILOSOFÍA ───────── */}
      <section className="bg-ink-2 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading
            round="04"
            eyebrow="Nuestra filosofía"
            title="No somos un gimnasio más"
            intro="Somos un club premium de boxeo: entrenamiento de calidad, profesionalismo, comunidad y una identidad propia."
          />
          <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
            <ul className="grid gap-3 sm:grid-cols-2">
              {PHILOSOPHY.map((p, i) => (
                <li key={p.title} className={`reveal glass rounded-2xl p-5 ${i === PHILOSOPHY.length - 1 ? "sm:col-span-2" : ""}`}>
                  <p className="font-display text-sm font-bold tracking-[0.2em] text-cyan">0{i + 1}</p>
                  <h3 className="font-display text-2xl font-extrabold uppercase text-white">{p.title}</h3>
                  <p className="mt-1 text-sm text-slate-300">{p.text}</p>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-3">
              <div className="reveal relative col-span-2 aspect-[4/3] overflow-hidden rounded-2xl">
                <Image
                  src="/img/comunidad-noche.webp"
                  alt="Alumnos de Blue House Boxing posando juntos después de entrenar"
                  fill
                  sizes="(min-width:1024px) 40vw, 100vw"
                  className="object-cover object-top"
                />
              </div>
              <div className="reveal relative aspect-square overflow-hidden rounded-2xl">
                <Image
                  src="/img/comunidad-dia.webp"
                  alt="Grupo de alumnos de Blue House Boxing con vendas de colores"
                  fill
                  sizes="(min-width:1024px) 20vw, 50vw"
                  className="object-cover object-top"
                />
              </div>
              <div className="reveal relative aspect-square overflow-hidden rounded-2xl">
                <Image
                  src="/img/sede.webp"
                  alt="Zona de sacos de la sede de Blue House Boxing en Engativá"
                  fill
                  sizes="(min-width:1024px) 20vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── ROUND 05 · KIDS ───────── */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2">
        <div className="order-2 lg:order-1">
          <SectionHeading
            round="05"
            eyebrow="Kids"
            title="Boxeo para niños y niñas de 6 a 12"
            intro="El boxeo también es para los más pequeños: disciplina, coordinación y confianza desde temprano."
          />
          <Link href="/boxeo-para-ninos" className="btn btn-primary">
            Ver programa Kids <ArrowRight size={18} aria-hidden />
          </Link>
        </div>
        <div className="reveal relative order-1 mx-auto w-full max-w-xs overflow-hidden rounded-3xl border border-white/10 lg:order-2">
          <VideoLoop
            src="/media/kids.mp4"
            poster="/media/kids-poster.webp"
            label="Niños entrenando boxeo en Blue House Boxing"
            className="aspect-[9/16] w-full object-cover"
          />
        </div>
      </section>

      {/* ───────── ROUND 06 · EQUIPO ───────── */}
      <section className="bg-ink-2 py-20 sm:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SectionHeading round="06" eyebrow="El equipo" title="Quienes están detrás del club" />
          <ul className="grid gap-4 md:grid-cols-3">
            {TEAM.map((m) => (
              <li key={m.name} className="reveal glass flex items-center gap-4 rounded-2xl p-5">
                <span
                  aria-hidden
                  className="font-display flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-royal text-2xl font-extrabold text-white"
                >
                  {m.name
                    .split(" ")
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <div>
                  <h3 className="font-display text-2xl font-extrabold uppercase text-white">{m.name}</h3>
                  <p className="text-sm font-semibold text-cyan">{m.role}</p>
                  <p className="text-sm text-slate-400">{m.note}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────── ROUND 07 · UBICACIÓN ───────── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
        <SectionHeading round="07" eyebrow="Visítanos" title="Ven a conocer el club" />
        <div className="grid gap-6 md:grid-cols-2">
          <address className="reveal glass rounded-2xl p-6 not-italic">
            <p className="flex items-start gap-3 text-lg text-white">
              <MapPin className="mt-1 shrink-0 text-cyan" size={20} aria-hidden /> {ADDRESS_LINE}
            </p>
            <p className="mt-3 text-sm text-slate-400">
              Horarios y cupos: te los confirmamos por WhatsApp para que llegues sin sorpresas.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a href={MAPS_URL} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                Cómo llegar
              </a>
              <a href={waLink()} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
                <MessageCircle size={18} aria-hidden /> {SITE.phoneDisplay}
              </a>
            </div>
            <p className="mt-5 text-sm text-slate-400">
              Síguenos en{" "}
              <a className="font-semibold text-white underline decoration-cyan underline-offset-4" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
                @{SITE.instagram}
              </a>
            </p>
          </address>
          <div className="reveal relative min-h-64 overflow-hidden rounded-2xl border border-white/10">
            <Image
              src="/img/sede.webp"
              alt="Interior de la sede de Blue House Boxing"
              fill
              sizes="(min-width:768px) 45vw, 100vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* ───────── ROUND 08 · FAQ ───────── */}
      <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6 sm:pb-28">
        <SectionHeading round="08" eyebrow="Preguntas frecuentes" title="Lo que todos preguntan" />
        <Faq />
      </section>

      <CtaBand />
    </>
  );
}
