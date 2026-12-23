import React, { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { Login } from './Login'
import { SuspendedAccount } from './SuspendedAccount'
import { PendingApproval } from './PendingApproval'
import {
  isAdmin,
  isClientActive,
  getSubscriptionExpiry,
  getClientIdFromSession,
} from '../lib/supabase'
import { fetchAccountStatus, AccountStatus } from '../services/api/accountStatus'
import { Skeleton } from './ui/skeleton'
import { SectionSkeleton } from './skeletons/SectionSkeleton'
import { parseRoute } from '../lib/dashboardRoute'

interface ProtectedRouteProps {
  children: React.ReactNode
}

// Mientras se valida la sesión: el esqueleto de la app (menú lateral + la sección de la URL cargando).
const Cargando: React.FC = () => (
  <div className="min-h-screen bg-gray-50" aria-busy="true" aria-label="Cargando">
    <aside className="fixed top-0 left-0 hidden h-full w-64 flex-col gap-3 border-r border-[#0a2a5a] bg-[#05163b] p-4 md:flex">
      <div className="mb-4 flex items-center gap-2 px-2">
        <img src="/favicon.ico" alt="" className="h-7 w-7" />
        <span className="text-sm font-bold tracking-wide text-white">uMindsAI</span>
      </div>
      <Skeleton className="h-8 w-full bg-white/10" />
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-2 px-2 py-1.5">
          <Skeleton className="h-5 w-5 shrink-0 bg-white/10" />
          <Skeleton className={`h-3.5 bg-white/10 ${i % 3 === 0 ? 'w-24' : i % 3 === 1 ? 'w-32' : 'w-20'}`} />
        </div>
      ))}
    </aside>
    <div className="md:ml-64 p-4 md:p-8">
      <SectionSkeleton page={parseRoute(window.location.pathname).page} />
    </div>
  </div>
)

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { user, loading } = useAuth()

  // Estado de aprobación de la cuenta. El registro en Supabase Auth está abierto (email y
  // Google), así que autenticarse no implica tener acceso: hace falta que un admin asigne
  // un client_id. Sin este chequeo el usuario entraba al dashboard vacío y veía
  // "No se encontró client_id. Por favor, inicia sesión nuevamente" — un loop, porque
  // volver a loguearse no cambia nada.
  //
  // Arranque optimista: si ya hay clientId en sessionStorage la cuenta está habilitada sin
  // preguntar, así el usuario normal no paga un round-trip extra en cada carga. Solo las
  // cuentas sin clientId (recién llegadas, o en el primer login antes de que getClientId
  // termine) pasan por el chequeo contra el backend.
  const [status, setStatus] = useState<AccountStatus | 'checking'>(() =>
    getClientIdFromSession() ? 'active' : 'checking',
  )

  useEffect(() => {
    if (!user || status !== 'checking') return

    let cancelado = false
    fetchAccountStatus().then((resultado) => {
      if (!cancelado) setStatus(resultado)
    })
    return () => {
      cancelado = true
    }
  }, [user, status])

  if (loading) return <Cargando />

  if (!user) return <Login />

  if (status === 'checking') return <Cargando />

  if (status === 'pending') return <PendingApproval />

  // Admin siempre pasa — verá un banner en el dashboard si el cliente está suspendido
  if (!isAdmin() && !isClientActive()) {
    return <SuspendedAccount expiresAt={getSubscriptionExpiry()} />
  }

  return <>{children}</>
}
