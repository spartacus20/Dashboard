import { Skeleton } from "../../ui/skeleton"

/** Tarjetas de campaña de mentira mientras carga la lista (misma forma que las reales). */
export function CampaignCardsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className={`h-4 ${i % 2 ? "w-40" : "w-56"}`} />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="h-3 w-64 max-w-full" />
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-7 w-20 rounded-lg" />
              <Skeleton className="h-7 w-16 rounded-lg" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-2 flex-1 min-w-[140px] rounded-full" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Panel del historial de campañas (encabezado, filtros y tarjetas) mientras carga. */
export function CampaignPanelSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-lg border border-slate-200" aria-busy="true" aria-label="Cargando">
      <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-blue-50">
        <h3 className="text-lg font-semibold text-slate-800">Campañas</h3>
        <div className="flex flex-wrap gap-2 items-center">
          <Skeleton className="h-[38px] w-64 rounded-lg" />
          <Skeleton className="h-9 w-[50px] rounded-md" />
          <Skeleton className="h-9 w-[150px] rounded-md" />
        </div>
      </div>
      <div className="px-6 py-3 border-b border-slate-200 flex flex-wrap items-center gap-2 bg-white">
        <Skeleton className="h-9 w-44 rounded-lg" />
        <Skeleton className="h-9 w-44 rounded-lg" />
        <Skeleton className="h-9 w-40 rounded-lg" />
        <Skeleton className="ml-auto h-3 w-20" />
      </div>
      <div className="p-6">
        <CampaignCardsSkeleton />
      </div>
    </div>
  )
}

/** Campaña: igual que pages/Campaign.tsx mientras carga el historial. */
export function CampaignSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">Campaña</h2>
          <p className="text-slate-600">Historial de campañas y creación de nuevas desde CSV</p>
        </div>
      </div>
      <CampaignPanelSkeleton />
    </div>
  )
}
