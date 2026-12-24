import type { ReactNode } from "react"
import { Bot, Calendar, Globe, KeyRound, Lock, Mail, User } from "lucide-react"
import { Skeleton } from "../../ui/skeleton"
import { ButtonSkeleton } from "../parts"

const LABEL = "flex items-center gap-2 text-sm font-medium text-slate-700"

function Field({ label, hint, children }: { label: ReactNode; hint?: string; children?: ReactNode }) {
  return (
    <div className="space-y-2">
      <span className={LABEL}>{label}</span>
      {children ?? <Skeleton className="h-10 w-full" />}
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  )
}

function CardHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="px-6 py-5 border-b border-slate-100">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
    </div>
  )
}

function CardFooter({ buttonWidth }: { buttonWidth: number }) {
  return (
    <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
      <ButtonSkeleton width={buttonWidth} className="rounded-md" />
    </div>
  )
}

/**
 * Configuración: igual que pages/Configuracion.tsx al abrir (pestaña "Mi cuenta").
 * La tarjeta de créditos no va: solo la ven los clientes prepago y no aparece hasta que carga.
 * Seguridad muestra el cambio de contraseña (cuentas con email, el caso por defecto).
 */
export function ConfiguracionSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">
        Configuración
      </h1>
      <p className="text-slate-600 mb-6">Gestiona los datos básicos de tu cuenta.</p>

      <div className="flex border-b border-slate-200 mb-6">
        <span className="flex items-center gap-2 px-6 py-3 font-medium text-blue-600 border-b-2 border-blue-600">
          <User className="w-5 h-5" />
          Mi cuenta
        </span>
        <span className="flex items-center gap-2 px-6 py-3 font-medium text-slate-600">
          <KeyRound className="w-5 h-5" />
          Tokens de API
        </span>
        <span className="flex items-center gap-2 px-6 py-3 font-medium text-slate-600">
          <Bot className="w-5 h-5" />
          Agentes de IA
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <CardHeader title="Tu cuenta" subtitle="Información vinculada a tu acceso al dashboard." />
          <div className="px-6 py-6 space-y-6">
            <Field
              label={<><User className="w-4 h-4 text-slate-400" />Nombre</>}
              hint="Se muestra en el menú lateral y en la interfaz del dashboard."
            />
            <Field
              label={<><Mail className="w-4 h-4 text-slate-400" />Correo electrónico</>}
              hint="Para cambiar tu correo electrónico, contacta con un administrador."
            />
            <Field
              label={<><Globe className="w-4 h-4 text-slate-400" />Zona horaria</>}
              hint="Define en qué huso horario ves las fechas del dashboard."
            >
              <div className="flex gap-2">
                <Skeleton className="flex-1 h-10" />
                <ButtonSkeleton width={84} className="shrink-0 rounded-md" />
              </div>
            </Field>
            <div className="rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
              <div className="flex items-start gap-3">
                <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-700">Activa desde</p>
                  <Skeleton className="h-4 w-32 mt-1" />
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    Estado actual:
                    <Skeleton className="inline-block h-3 w-12" />
                  </p>
                </div>
              </div>
            </div>
          </div>
          <CardFooter buttonWidth={140} />
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <CardHeader title="Seguridad" subtitle="Actualiza la contraseña de acceso al dashboard." />
          <div className="px-6 py-6 space-y-4">
            <Field label={<><Lock className="w-4 h-4 text-slate-400" />Contraseña actual</>} />
            <Field label="Nueva contraseña" hint="Mínimo 8 caracteres." />
            <Field label="Confirmar nueva contraseña" />
          </div>
          <CardFooter buttonWidth={156} />
        </div>
      </div>
    </div>
  )
}
