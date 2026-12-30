import { Skeleton } from "../../ui/skeleton"

// Tarjeta de métrica del Dashboard (Card con título e ícono centrados, número y detalle).
function MetricCardSkeleton() {
  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-lg">
      <div className="flex flex-row items-center justify-center gap-2 p-6 pb-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-4 w-4 rounded-full" />
      </div>
      <div className="flex flex-col items-center justify-center gap-1.5 p-6 pt-0">
        <Skeleton className="h-7 w-20" />
        <Skeleton className="h-3 w-32" />
      </div>
    </div>
  )
}

// Card de gráfico del Dashboard (título, descripción y área de 300px).
function ChartCardSkeleton() {
  return (
    <div className="mb-8 rounded-xl border border-slate-200 bg-white shadow-lg">
      <div className="space-y-2 p-6">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <div className="p-0 md:p-6 md:pt-0">
        <Skeleton className="h-[300px] w-full rounded-xl" />
      </div>
    </div>
  )
}

/**
 * Cuerpo del Dashboard mientras carga (debajo del título): la barra de filtros, las dos filas de
 * tarjetas de métricas y la primera fila de gráficos. pages/Dashboard.tsx lo usa en su carga.
 */
export function DashboardBodySkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando">
      {/* Barra de filtros de período */}
      <div className="mb-6 flex flex-wrap gap-4 items-center p-4 bg-slate-100 rounded-lg border border-slate-200">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-700">Período:</span>
          <Skeleton className="h-10 w-48" />
        </div>
        <Skeleton className="h-9 w-9" />
      </div>

      {/* Las dos filas de tarjetas de métricas */}
      <div className="grid gap-4 mb-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <MetricCardSkeleton key={i} />
        ))}
      </div>
      <div className="grid gap-4 mb-8 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <MetricCardSkeleton key={i} />
        ))}
      </div>

      {/* Primera fila de gráficos */}
      <div className="grid gap-4 mb-8 md:grid-cols-2">
        <ChartCardSkeleton />
        <ChartCardSkeleton />
      </div>
    </div>
  )
}

/** Dashboard: igual que pages/Dashboard.tsx mientras carga los datos (título real + cuerpo). */
export function DashboardSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">
          Dashboard
        </h2>
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-slate-600">Análisis de llamadas con uMindsAI</p>
        </div>
      </div>
      <DashboardBodySkeleton />
    </div>
  )
}
