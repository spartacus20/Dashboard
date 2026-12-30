import { Skeleton } from "../../ui/skeleton"
import { ButtonSkeleton } from "../parts"

// Códigos fijos de la sección (mismo orden y colores que CODE_COLORS en pages/Recoveries.tsx).
const CODES: [string, string][] = [
  ["TON", "#10b981"],
  ["CSP1", "#3b82f6"],
  ["CSP2", "#6366f1"],
  ["MCT", "#f59e0b"],
  ["TDP", "#ef4444"],
  ["PRO", "#8b5cf6"],
  ["ADP", "#ec4899"],
  ["CEC", "#06b6d4"],
  ["CFA", "#94a3b8"],
]

/** Gráfico de distribución (dona + leyenda) mientras cargan los conteos. */
export function RecoveriesDonutSkeleton() {
  return (
    <div className="flex flex-col md:flex-row items-center justify-center gap-8 py-4 min-h-[320px]" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-60 w-60 shrink-0 rounded-full" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 w-full md:w-auto">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-3 w-3 shrink-0 rounded-full" />
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Filas del resumen de métricas mientras cargan los conteos. */
export function RecoveriesMetricRowsSkeleton() {
  return (
    <>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 p-3 rounded-xl border border-slate-100">
          <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-5 w-10 shrink-0" />
        </div>
      ))}
    </>
  )
}

/** Tarjetas de llamadas de mentira mientras carga el detalle (misma forma que las reales). */
export function RecoveriesListSkeleton() {
  return (
    <div className="p-6 space-y-4" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="bg-white border border-slate-200 shadow-xl shadow-slate-200/50 rounded-[16px] p-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
            <div className="flex items-start gap-4">
              <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
              <div className="space-y-2 pt-1">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-3.5 w-72" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-7 w-14 rounded-lg" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-2">
            <div className="space-y-3">
              <Skeleton className="h-3.5 w-40" />
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3.5 w-28" />
            </div>
            <div className="md:col-span-2 space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-9 w-44 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Recobros: igual que pages/Recoveries.tsx mientras cargan los conteos y el detalle (período «Hoy»). */
export function RecoveriesSectionSkeleton() {
  return (
    <div className="p-8 space-y-6" aria-busy="true" aria-label="Cargando">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800">
          Análisis de códigos de resultado
        </h2>
        <p className="text-slate-500">
          Visualización detallada de distribución y métricas de recobro para el período actual.
        </p>
      </div>

      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 mr-1">Período:</span>
            <Skeleton className="h-10 w-48 rounded-md" />
            <Skeleton className="ml-1 h-4 w-32" />
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <ButtonSkeleton width={124} />
            <ButtonSkeleton width={150} />
            <Skeleton className="h-8 w-10 rounded-md" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">Distribución por código de análisis</h3>
              <p className="text-sm text-slate-500">Composición porcentual del volumen total de llamadas</p>
            </div>
          </div>
          <RecoveriesDonutSkeleton />
          <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-9 gap-2 mt-6 pt-4 border-t border-slate-100">
            {CODES.map(([code, color]) => (
              <div key={code} className="bg-slate-50 p-2 rounded-lg border border-slate-200 flex flex-col items-center justify-center w-full">
                <span className="text-xs font-bold text-slate-500 mb-1">{code}</span>
                <div className="w-full h-1 rounded-full" style={{ backgroundColor: color }} />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex-1">
            <div className="mb-6">
              <h3 className="text-lg font-bold text-slate-900">Resumen Métricas</h3>
            </div>
            <div className="space-y-3">
              <RecoveriesMetricRowsSkeleton />
            </div>
            <div className="mt-8 pt-6 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Total Registros</span>
                <span className="text-2xl font-black text-[#0a2a5a]">
                  <Skeleton className="inline-block h-7 w-16 align-middle" />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-6 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-lg font-bold text-slate-900">Detalle de últimas capturas</h3>
            <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 sm:items-end sm:justify-end">
              <Skeleton className="h-[38px] min-w-[140px] sm:w-[160px] rounded-lg" />
              <Skeleton className="h-[38px] min-w-[140px] sm:w-[160px] rounded-lg" />
              <Skeleton className="h-[38px] min-w-[140px] sm:w-[200px] rounded-lg" />
              <Skeleton className="h-[38px] min-w-[160px] sm:w-[180px] rounded-lg" />
            </div>
          </div>
        </div>
        <RecoveriesListSkeleton />
      </div>
    </div>
  )
}
