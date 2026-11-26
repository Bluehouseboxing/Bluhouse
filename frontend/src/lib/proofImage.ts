// Preparacion del comprobante en el navegador. Las capturas de un celular suelen pesar 3-8 MB y el servidor
// rechaza lo que pase de 3 MB: se reducen aqui para que el alumno no tenga que pelear con el tamano.

export const MAX_PROOF_BYTES = 3 * 1024 * 1024
export const MAX_PROOF_SIDE = 2000
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

/** Mensaje de error si el archivo no sirve como comprobante, o null si esta bien. */
export function proofFileProblem(file: { type: string; size: number }): string | null {
  if (!ACCEPTED.includes(file.type)) return 'El comprobante debe ser una imagen JPG, PNG o WEBP (una captura de pantalla sirve).'
  if (file.size === 0) return 'El archivo esta vacio.'
  return null
}

/** Reduce y comprime la imagen a JPEG si hace falta. Si el navegador no puede, devuelve el original. */
export async function prepareProofImage(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    const scale = Math.min(1, MAX_PROOF_SIDE / Math.max(bitmap.width, bitmap.height))
    if (scale === 1 && file.size <= MAX_PROOF_BYTES && file.type === 'image/jpeg') {
      bitmap.close()
      return file
    }
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    for (const quality of [0.85, 0.7, 0.55]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
      if (blob && blob.size <= MAX_PROOF_BYTES) {
        return new File([blob], 'comprobante.jpg', { type: 'image/jpeg' })
      }
    }
  } catch {
    // sin soporte de createImageBitmap/canvas: se intenta con el original
  }
  return file
}

/** "180000" -> 180000; ignora puntos, comas, espacios y el simbolo $. Devuelve null si no hay un numero entero positivo. */
export function parsePesos(input: string): number | null {
  const digits = input.replace(/\D/g, '')
  if (!digits) return null
  const value = Number(digits)
  return Number.isSafeInteger(value) && value > 0 ? value : null
}
