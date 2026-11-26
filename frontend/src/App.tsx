import { lazy, Suspense } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import ProtectedRoute from './components/auth/ProtectedRoute'
import { AuthProvider } from './hooks/useAuth'
import { ToastProvider } from './components/ui/Toast'

// El sitio publico vive ahora en /web (Next.js). Este bundle es solo el aplicativo interno,
// y cada pagina se carga bajo demanda para que el coach en el celular descargue lo minimo.
const LoginPage = lazy(() => import('./pages/LoginPage'))
const RegistroPage = lazy(() => import('./pages/RegistroPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const ClassesPage = lazy(() => import('./pages/ClassesPage'))
const BookingsPage = lazy(() => import('./pages/BookingsPage'))
const PaymentsPage = lazy(() => import('./pages/PaymentsPage'))
const StudentsPage = lazy(() => import('./pages/StudentsPage'))
const CrmPage = lazy(() => import('./pages/CrmPage'))
const FinancePage = lazy(() => import('./pages/FinancePage'))
const EventsPage = lazy(() => import('./pages/EventsPage'))
const WhatsappConnectionPage = lazy(() => import('./pages/WhatsappConnectionPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const SettingsPage = lazy(() => import('./pages/SettingsPage'))
const AuditLogPage = lazy(() => import('./pages/AuditLogPage'))

type AllowedRoles = Parameters<typeof ProtectedRoute>[0]['allowedRoles']

function Protected({ children, roles }: { children: ReactNode; roles?: AllowedRoles }) {
  return (
    <ProtectedRoute allowedRoles={roles}>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  )
}

function PageFallback() {
  return (
    <div role="status" aria-live="polite" className="flex h-screen items-center justify-center text-sm text-slate-600">
      Cargando…
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/registro" element={<RegistroPage />} />

            <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
            <Route path="/clases" element={<Protected><ClassesPage /></Protected>} />
            <Route path="/pagos" element={<Protected roles={['STUDENT']}><PaymentsPage /></Protected>} />
            <Route path="/reservas" element={<Protected roles={['STUDENT']}><BookingsPage /></Protected>} />
            <Route path="/alumnos" element={<Protected roles={['SUPERADMIN', 'PARTNER', 'COACH']}><StudentsPage /></Protected>} />
            <Route path="/crm" element={<Protected roles={['SUPERADMIN', 'COACH']}><CrmPage /></Protected>} />
            <Route path="/finanzas" element={<Protected roles={['SUPERADMIN', 'PARTNER']}><FinancePage /></Protected>} />
            <Route path="/eventos" element={<Protected><EventsPage /></Protected>} />
            <Route path="/whatsapp" element={<Protected roles={['SUPERADMIN']}><WhatsappConnectionPage /></Protected>} />
            <Route path="/perfil" element={<Protected><ProfilePage /></Protected>} />
            <Route path="/configuracion" element={<Protected roles={['SUPERADMIN']}><SettingsPage /></Protected>} />
            <Route path="/auditoria" element={<Protected roles={['SUPERADMIN']}><AuditLogPage /></Protected>} />

            {/* Antiguas rutas publicas: ahora las atiende el sitio nuevo. Quien llegue aqui entra al ERP. */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </ToastProvider>
    </AuthProvider>
  )
}
