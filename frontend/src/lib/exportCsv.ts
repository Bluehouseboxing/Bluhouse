// Exportacion de CSV sin librerias externas (nada de xlsx/sheetjs): armamos el
// texto CSV a mano y disparamos la descarga con un Blob + <a download>. Esto
// SI funciona de forma confiable porque la descarga la inicia codigo de la
// propia pagina (a diferencia de un link estatico a un archivo externo).

/** Escapa un valor para CSV: lo envuelve en comillas si contiene coma, comilla o salto de linea. */
function escapeCsvValue(value: string | number): string {
  const str = String(value)
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Genera un CSV en memoria a partir de un arreglo de filas (objetos planos) y
 * dispara su descarga en el navegador. Usa punto y coma como separador no,
 * coma estandar; agrega BOM UTF-8 al inicio para que Excel detecte bien la
 * codificacion y los acentos/eñes no se vean rotos al abrirlo.
 */
export function downloadCsv(filename: string, rows: Record<string, string | number>[]): void {
  if (rows.length === 0) return

  const headers = Object.keys(rows[0])
  const lines = [
    headers.map(escapeCsvValue).join(','),
    ...rows.map((row) => headers.map((header) => escapeCsvValue(row[header] ?? '')).join(',')),
  ]
  const csvContent = lines.join('\r\n')

  const BOM = '﻿'
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
