import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Página no encontrada", robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70svh] max-w-2xl flex-col items-center justify-center px-4 pt-24 text-center">
      <p className="round-tag">Error 404</p>
      <h1 className="font-display mt-3 text-6xl font-extrabold uppercase text-white">Fuera del ring</h1>
      <p className="mt-4 text-slate-300">Esta página no existe o se movió. Volvamos al centro del ring.</p>
      <Link href="/" className="btn btn-primary mt-8">
        Ir al inicio
      </Link>
    </section>
  );
}
