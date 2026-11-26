import { useEffect, useState } from 'react'
import { AlertTriangle, Check, ImageOff, X } from 'lucide-react'
import Modal from '../ui/Modal'
import Skeleton from '../ui/Skeleton'
import { api } from '../../lib/api'
import type { DemoVoucher } from '../../lib/demoData'

const money = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })

interface Props {
  voucher: DemoVoucher | null
  busy: boolean
  onClose: () => void
  onDecide: (voucher: DemoVoucher, decision: 'APPROVED' | 'REJECTED') => void
}

function Body({ voucher, busy, onDecide }: { voucher: DemoVoucher; busy: boolean; onDecide: Props['onDecide'] }) {
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  // El comprobante se descarga con la sesion del admin y vive solo en memoria (URL de objeto): nunca queda
  // en una URL publica ni en cache del navegador.
  useEffect(() => {
    if (voucher.has_proof === false) {
      setFailed(true)
      return
    }
    let objectUrl: string | null = null
    let cancelled = false
    api
      .getBlob(`/finance/payments/${voucher.id}/proof`)
      .then((blob) => {
        if (cancelled) return
        objectUrl = URL.createObjectURL(blob)
        setUrl(objectUrl)
      })
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [voucher.id, voucher.has_proof])

  const mismatch = voucher.expected_amount != null && voucher.expected_amount !== voucher.amount

  return (
    <div>
      <div className="mb-4 flex min-h-[160px] items-center justify-center overflow-hidden rounded-lg bg-slate-100">
        {url && <img src={url} alt={`Comprobante de pago de ${voucher.student_name}`} className="max-h-[38vh] w-full object-contain sm:max-h-[60vh]" />}
        {!url && !failed && <Skeleton className="h-56 w-full" />}
        {failed && (
          <div className="flex flex-col items-center gap-2 p-6 text-center text-sm text-slate-500">
            <ImageOff size={28} strokeWidth={1.5} aria-hidden="true" />
            No se pudo cargar la imagen del comprobante. Verifica el pago por otro medio antes de aprobar.
          </div>
        )}
      </div>

      <dl className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        <dt className="text-slate-500">Alumno</dt>
        <dd className="text-right font-medium text-slate-900">{voucher.student_name}</dd>
        <dt className="text-slate-500">Concepto</dt>
        <dd className="text-right font-medium text-slate-900">{voucher.plan_name ?? voucher.concept}</dd>
        <dt className="text-slate-500">Monto pagado</dt>
        <dd className="text-right font-semibold text-slate-900">{money.format(voucher.amount)}</dd>
        {voucher.expected_amount != null && (
          <>
            <dt className="text-slate-500">Precio del plan</dt>
            <dd className="text-right text-slate-700">{money.format(voucher.expected_amount)}</dd>
          </>
        )}
      </dl>

      {mismatch && (
        <p role="alert" className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
          <AlertTriangle size={14} strokeWidth={1.75} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
          El monto no coincide con el precio del plan. Aprueba solo si acordaron un descuento o un abono.
        </p>
      )}

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onDecide(voucher, 'APPROVED')}
          disabled={busy}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-primary)] text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          <Check size={16} strokeWidth={2} aria-hidden="true" />
          {busy ? 'Guardando...' : 'Aprobar pago'}
        </button>
        <button
          type="button"
          onClick={() => onDecide(voucher, 'REJECTED')}
          disabled={busy}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <X size={16} strokeWidth={2} aria-hidden="true" />
          Rechazar
        </button>
      </div>
    </div>
  )
}

/** Revisar un comprobante: ver la imagen y comparar monto vs plan ANTES de aprobar (antes se aprobaba a ciegas). */
export default function VoucherReviewModal({ voucher, busy, onClose, onDecide }: Props) {
  return (
    <Modal open={Boolean(voucher)} onClose={onClose} title="Revisar comprobante" maxWidthClassName="max-w-xl">
      {voucher && <Body key={voucher.id} voucher={voucher} busy={busy} onDecide={onDecide} />}
    </Modal>
  )
}
