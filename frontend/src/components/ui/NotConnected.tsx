import { Hammer } from 'lucide-react'

/**
 * Vista que todavia no tiene endpoint en la API. En modo real NO se rellena con datos de
 * ejemplo (un alumno veria asistencias inventadas como si fueran suyas): se dice la verdad.
 */
export default function NotConnected({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
      <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Hammer size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <h2 className="font-display text-lg font-bold text-slate-900">{title}</h2>
      <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{detail}</p>
    </div>
  )
}
