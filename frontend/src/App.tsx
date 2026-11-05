import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import ProtectedRoute from './components/auth/ProtectedRoute'
import { AuthProvider } from './hooks/useAuth'
import { ToastProvider } from './components/ui/Toast'
import LandingPage from './pages/LandingPage'
import GymLandingPage from './pages/GymLandingPage'
import LoginPage from './pages/LoginPage'
import RegistroPage from './pages/RegistroPage'
import DashboardPage from './pages/DashboardPage'
import ClassesPage from './pages/ClassesPage'
import BookingsPage from './pages/BookingsPage'
import StudentsPage from './pages/StudentsPage'
import CrmPage from './pages/CrmPage'
import FinancePage from './pages/FinancePage'
import EventsPage from './pages/EventsPage'
import WhatsappConnectionPage from './pages/WhatsappConnectionPage'
import ProfilePage from './pages/ProfilePage'
import SettingsPage from './pages/SettingsPage'
import AuditLogPage from './pages/AuditLogPage'

function Protected({ children, roles }: { children: ReactNode; roles?: Parameters<typeof ProtectedRoute>[0]['allowedRoles'] }) {
  return (
    <ProtectedRoute allowedRoles={roles}>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <Routes>
        {/* "/" ahora es el sitio publico del gimnasio (lo que ve cualquier
            visitante o prospecto) -- pedido explicito del dueño. "/gimnasio"
            se mantiene como alias para no romper links existentes que ya
            apuntaban ahi. La vieja portada de venta del software se movio a
            "/propuesta" (sigue publica, para presentarla a inversionistas/socios). */}
        <Route path="/" element={<GymLandingPage />} />
        <Route path="/gimnasio" element={<GymLandingPage />} />
        <Route path="/propuesta" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegistroPage />} />

        <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
        <Route path="/clases" element={<Protected><ClassesPage /></Protected>} />
        <Route path="/reservas" element={<Protected><BookingsPage /></Protected>} />
        <Route
          path="/alumnos"
          element={
            <Protected roles={['SUPERADMIN', 'PARTNER', 'COACH']}>
              <StudentsPage />
            </Protected>
          }
        />
        <Route
          path="/crm"
          element={
            <Protected roles={['SUPERADMIN', 'COACH']}>
              <CrmPage />
            </Protected>
          }
        />
        <Route
          path="/finanzas"
          element={
            <Protected roles={['SUPERADMIN', 'PARTNER']}>
              <FinancePage />
            </Protected>
          }
        />
        <Route path="/eventos" element={<Protected><EventsPage /></Protected>} />
        <Route
          path="/whatsapp"
          element={
            <Protected roles={['SUPERADMIN']}>
              <WhatsappConnectionPage />
            </Protected>
          }
        />
        <Route path="/perfil" element={<Protected><ProfilePage /></Protected>} />
        <Route
          path="/configuracion"
          element={
            <Protected roles={['SUPERADMIN']}>
              <SettingsPage />
            </Protected>
          }
        />
        <Route
          path="/auditoria"
          element={
            <Protected roles={['SUPERADMIN']}>
              <AuditLogPage />
            </Protected>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </ToastProvider>
    </AuthProvider>
  )
}
