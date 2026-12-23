import { AlertTriangle, Phone } from "lucide-react"
import { Skeleton } from "../../ui/skeleton"

/** Lista de números en skeleton (info de paginación + filas), la misma que muestra la página al cargar. */
export function PhoneListSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando">
      <div className="flex items-center justify-between pb-1">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-24" />
      </div>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <Skeleton className="h-10 w-10 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56 max-w-full" />
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Skeleton className="h-7 w-20 rounded-lg" />
              <Skeleton className="h-7 w-20 rounded-lg" />
              <Skeleton className="h-7 w-24 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Números de teléfono: igual que pages/PhoneNumbers.tsx (pestaña Números de Teléfono) mientras carga. */
export function PhonesSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">
          Números de Teléfono
        </h2>
        <p className="text-slate-600">Gestiona los números de teléfono asociados a tus agentes de IA</p>
      </div>

      {/* Pestañas */}
      <div className="flex border-b border-slate-200 mb-6">
        <span className="flex items-center gap-2 px-6 py-3 font-medium text-blue-600 border-b-2 border-blue-600">
          <Phone className="w-5 h-5" />
          Números de Teléfono
        </span>
        <span className="flex items-center gap-2 px-6 py-3 font-medium text-slate-600">
          <AlertTriangle className="w-5 h-5" />
          Números Bloqueados
        </span>
      </div>

      <div className="bg-white rounded-xl shadow-lg border border-slate-200">
        <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-blue-50">
          <h3 className="text-lg font-semibold text-slate-800">Números de Teléfono</h3>
          <div className="flex flex-wrap gap-2 items-center justify-end">
            {/* Buscador, Añadir Número, Actualizar y Eliminar */}
            <Skeleton className="h-[38px] w-48 rounded-lg" />
            <Skeleton className="h-9 w-[150px] rounded-lg" />
            <Skeleton className="h-[38px] w-[128px] rounded-lg" />
            <Skeleton className="h-10 w-[114px] rounded-lg" />
          </div>
        </div>
        <div className="p-6 space-y-6">
          <PhoneListSkeleton />
        </div>
      </div>
    </div>
  )
}
