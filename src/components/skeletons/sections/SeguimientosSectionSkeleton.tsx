import { PhoneCall, Settings } from "lucide-react"
import { Skeleton } from "../../ui/skeleton"

/** Métricas globales y tarjetas de campaña en skeleton (pestaña Registros, vista de campañas). */
export function SeguimientosCampaignsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mb-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-14" />
          </div>
        ))}
      </div>
      <div className="flex flex-col gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5 min-w-0 flex-1">
                <Skeleton className={`h-4 ${i % 2 ? "w-1/4" : "w-1/3"}`} />
                <Skeleton className="h-3 w-48" />
                <Skeleton className="h-3 w-28" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full shrink-0" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-2 w-full rounded-full" />
              <div className="flex gap-3">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
            <div className="flex justify-end">
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * Seguimientos: igual que pages/Seguimientos.tsx al abrir (pestaña Registros, vista de campañas,
 * que es la única que ve quien tiene acceso a la sección) mientras carga el resumen.
 */
export function SeguimientosSectionSkeleton() {
  return (
    <div className="p-8 space-y-6" aria-busy="true" aria-label="Cargando">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800">
            Seguimientos
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            <Skeleton className="inline-block h-3.5 w-96 max-w-full align-middle" />
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-[38px] w-[116px] rounded-lg" />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-6">
          <span className="flex items-center gap-2 pb-3 text-sm font-medium border-b-2 border-blue-600 text-blue-600">
            <PhoneCall className="w-4 h-4" />
            Registros
          </span>
          <span className="flex items-center gap-2 pb-3 text-sm font-medium border-b-2 border-transparent text-gray-500">
            <Settings className="w-4 h-4" />
            Configuración
          </span>
        </nav>
      </div>

      <div className="space-y-4">
        <SeguimientosCampaignsSkeleton />
      </div>
    </div>
  )
}
