import { AlertCircle, BarChart3, Calendar, CalendarDays, List } from "lucide-react"
import { Skeleton, SkeletonText } from "../../ui/skeleton"

/** Tarjetas de agenda en skeleton (vista Lista), las mismas que muestra pages/Agendas.tsx al cargar. */
export function AgendaListSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="bg-white border border-slate-200 shadow-xl shadow-slate-200/50 rounded-[16px] overflow-hidden">
          <div className="p-6">
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-start gap-4">
                <Skeleton className="h-12 w-12 rounded-xl" />
                <div className="space-y-2.5">
                  <Skeleton className="h-6 w-48" />
                  <Skeleton className="h-4 w-64 max-w-full" />
                </div>
              </div>
              <Skeleton className="h-10 w-10 rounded-lg" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-2">
              <SkeletonText lines={3} />
              <SkeletonText lines={3} />
              <SkeletonText lines={3} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

/** Promedio de llamadas por agenda en skeleton (número + gráfico). */
export function AgendaAverageSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center" aria-busy="true" aria-label="Cargando">
      <div className="space-y-2 flex flex-col items-center md:items-start">
        <Skeleton className="h-9 w-20" />
        <Skeleton className="h-4 w-44" />
      </div>
      <Skeleton className="md:col-span-2 h-[180px] w-full rounded-lg" />
    </div>
  )
}

const TAB = "flex items-center gap-2 px-6 py-3 font-medium"

/**
 * Agendas: igual que pages/Agendas.tsx al abrir (pestaña Lista de Agendas, vista Lista, rango Hoy)
 * mientras cargan las agendas y el promedio. Sin las tarjetas ni la pestaña de clientes solares.
 */
export function AgendasSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">
            Agendas
          </h1>
          <p className="text-slate-600">Gestiona tus agendas y visualiza el calendario</p>
        </div>
        <div className="flex items-center gap-3">
          <Skeleton className="h-9 w-[144px] rounded-lg" />
          <Skeleton className="h-[38px] w-[128px] rounded-lg" />
        </div>
      </div>

      {/* Card de Total */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg p-6 shadow-lg border border-slate-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-3 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-lg">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                  />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-800">Total</h3>
                <p className="text-sm text-slate-600">Todas las agendas</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold">
                <Skeleton className="inline-block h-8 w-12 align-middle" />
              </div>
              <div className="text-xs text-slate-500">
                <Skeleton className="inline-block h-3 w-12 align-middle" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pestañas */}
      <div className="flex border-b border-slate-200 mb-6">
        <span className={`${TAB} text-blue-600 border-b-2 border-blue-600`}>
          <List className="w-5 h-5" />
          Lista de Agendas
        </span>
        <span className={`${TAB} text-slate-600`}>
          <CalendarDays className="w-5 h-5" />
          Calendario
        </span>
        <span className={`${TAB} text-slate-600`}>
          <CalendarDays className="w-5 h-5" />
          Calendario de Agendas
        </span>
      </div>

      <div>
        {/* Promedio de llamadas por agenda */}
        <div className="rounded-xl border bg-white text-gray-900 mb-6 shadow-lg border-slate-200">
          <div className="flex flex-col space-y-1.5 p-6 pb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-lg">Promedio de llamadas por agenda</h3>
            </div>
            <p className="text-sm text-gray-400">Selecciona un rango para ver el promedio</p>
          </div>
          <div className="p-6 pt-0 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-slate-500 text-sm font-medium">Rango:</span>
              <div className="flex flex-wrap gap-2">
                <Skeleton className="h-[34px] w-[50px] rounded-lg" />
                <Skeleton className="h-[34px] w-[104px] rounded-lg" />
                <Skeleton className="h-[34px] w-[86px] rounded-lg" />
                <Skeleton className="h-[34px] w-[146px] rounded-lg" />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-[34px] w-[130px] rounded-lg" />
                <span className="text-slate-400 text-sm">–</span>
                <Skeleton className="h-[34px] w-[130px] rounded-lg" />
                <Skeleton className="h-8 w-[86px] rounded-lg" />
              </div>
            </div>
            <AgendaAverageSkeleton />
          </div>
        </div>

        {/* Detección de agendas duplicadas */}
        <div className="bg-white rounded-lg p-4 mb-4 shadow border border-amber-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-slate-800">Detección de agendas duplicadas</p>
              <p className="text-xs text-slate-500">Muestra solo las agendas que comparten el mismo número de teléfono.</p>
            </div>
          </div>
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-4 rounded" />
              <span className="text-sm text-slate-700">Ver solo teléfonos con agendas duplicadas</span>
            </div>
          </div>
        </div>

        {/* Cantidad + modo de vista */}
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-slate-500">
            <Skeleton className="inline-block h-3.5 w-36 align-middle" />
          </p>
          <Skeleton className="h-10 w-[184px] rounded-lg" />
        </div>

        {/* Filtros de lista + día agendado */}
        <div className="mb-6 space-y-2">
          <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-sm">
            <div className="flex flex-col-reverse sm:flex-row-reverse sm:flex-wrap sm:items-center gap-3 sm:gap-4">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0 sm:justify-end pt-3 border-t border-slate-100 sm:border-t-0 sm:pt-0 sm:border-l sm:border-slate-200 sm:pl-4">
                <span className="text-xs font-medium text-slate-600 shrink-0 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  Día agendado
                </span>
                <div className="relative flex-1 min-w-[140px] max-w-[200px]">
                  <Skeleton className="h-[38px] w-full rounded-lg" />
                </div>
              </div>
              <div className="relative w-full sm:w-auto sm:shrink-0">
                <Skeleton className="w-full sm:w-auto min-w-[220px] h-10 rounded-md" />
              </div>
            </div>
          </div>
        </div>

        <AgendaListSkeleton />
      </div>
    </div>
  )
}
