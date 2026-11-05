import type { ReactNode } from 'react'

interface PrintableReportProps {
  title: string
  subtitle?: string
  children: ReactNode
}

/**
 * Envoltorio para secciones que deben verse bien al "exportar a PDF". No
 * instalamos una libreria de generacion de PDF (jsPDF, etc. son pesadas para
 * este proyecto de bajo costo): en su lugar, el boton "Imprimir / PDF" llama
 * a window.print() (ver printReport() abajo) y el usuario elige "Guardar
 * como PDF" en el dialogo nativo de impresion del navegador - es una tecnica
 * real y confiable, no un placeholder.
 *
 * Este componente solo agrega un encabezado que unicamente se ve al imprimir
 * (print:block / hidden por defecto) con el titulo y la fecha de generacion.
 * El resto de la UI que no debe salir en el PDF (sidebar, header mobile,
 * selector de rol demo, botones de accion) se oculta en esos componentes con
 * la clase utilitaria "print:hidden" de Tailwind.
 */
export default function PrintableReport({ title, subtitle, children }: PrintableReportProps) {
  return (
    <div>
      <div className="hidden print:mb-4 print:block">
        <p className="text-lg font-semibold text-slate-900">{title}</p>
        {subtitle && <p className="text-sm text-slate-600">{subtitle}</p>}
        <p className="text-xs text-slate-500">Generado el {new Date().toLocaleString('es-CO')}</p>
      </div>
      {children}
    </div>
  )
}

/** Dispara el dialogo de impresion nativo del navegador para "exportar a PDF". */
export function printReport(): void {
  window.print()
}
