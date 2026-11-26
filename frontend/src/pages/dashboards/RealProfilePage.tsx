import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut, Users, Wallet } from 'lucide-react'
import Card from '../../components/ui/Card'
import Avatar from '../../components/ui/Avatar'
import RiskBadge from '../../components/ui/RiskBadge'
import AccountSecurity from './AccountSecurity'
import { useAuth } from '../../hooks/useAuth'
import { useResource } from '../../hooks/useResource'
import { api } from '../../lib/api'
import { ROLE_LABEL_ES, expiryLabel } from '../../lib/demoData'
import type { StudentMe } from '../../lib/apiTypes'

function StudentSummary() {
  const load = useCallback(() => api.get<StudentMe>('/students/me'), [])
  const { data } = useResource(load)
  if (!data) return null
  return (
    <div className="mb-5 rounded-lg bg-slate-50 p-4 text-sm">
      <div className="mb-2 flex items-center justify-between">
        <p className="font-medium text-slate-900">{data.plan_name ?? 'Sin membresia activa'}</p>
        <RiskBadge level={data.risk} />
      </div>
      {data.membership_active && data.membership_expires_on && (
        <p className="text-slate-600">
          {data.unlimited ? 'Clases ilimitadas' : `${data.classes_remaining} clases disponibles`} · {expiryLabel(data.membership_expires_on)}
        </p>
      )}
      <p className="mt-1 text-slate-500">{data.attended_last_30_days} clases en los ultimos 30 dias</p>
    </div>
  )
}

/** Perfil con datos reales de la cuenta (nada de ejemplo). */
export default function RealProfilePage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  if (!user) return null

  return (
    <div>
      <h1 className="mb-6 font-display text-2xl font-bold tracking-tight text-slate-900">Mi perfil</h1>
      <Card className="max-w-lg">
        <div className="mb-5 flex items-center gap-4">
          <Avatar name={user.full_name} size={80} />
          <div>
            <p className="text-lg font-semibold text-slate-900">{user.full_name}</p>
            <p className="text-sm text-slate-500">{ROLE_LABEL_ES[user.role] ?? user.role}</p>
          </div>
        </div>

        {user.role === 'STUDENT' && <StudentSummary />}

        {user.role === 'SUPERADMIN' && (
          <div className="mb-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => navigate('/finanzas')} className="flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 px-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Wallet strokeWidth={1.75} size={16} className="text-[var(--brand-primary)]" aria-hidden="true" />
              Ir a Finanzas
            </button>
            <button type="button" onClick={() => navigate('/crm')} className="flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 px-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Users strokeWidth={1.75} size={16} className="text-[var(--brand-primary)]" aria-hidden="true" />
              Ir a CRM
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => logout()}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <LogOut strokeWidth={1.75} size={16} aria-hidden="true" />
          Cerrar sesion
        </button>
      </Card>

      <AccountSecurity />
    </div>
  )
}
