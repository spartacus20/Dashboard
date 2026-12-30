import { Skeleton, SkeletonTableRows } from "../../ui/skeleton"

const COLUMNS = ["Fecha", "Duración", "Motivo fin", "Teléfono", "Session ID", "Estado"]

/** Tabla de grabaciones cargando (encabezados reales). pages/Recordings.tsx la usa en su carga. */
export function RecordingsTableSkeleton() {
  return (
    <div className="mb-6 rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm" aria-busy="true" aria-label="Cargando">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {COLUMNS.map((h) => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <SkeletonTableRows rows={8} cols={COLUMNS.length} cellClassName="px-4 py-3" rowClassName="border-b-0" />
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Grabaciones: igual que pages/Recordings.tsx mientras carga las llamadas. */
export function RecordingsSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800">Grabaciones</h2>
          <p className="text-sm text-slate-500 mt-0.5">Escucha y analiza las conversaciones de IA</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Actualizar datos, Exportar y Columnas */}
          <Skeleton className="h-[38px] w-[150px] rounded-lg" />
          <Skeleton className="h-[38px] w-[108px] rounded-lg" />
          <Skeleton className="h-[38px] w-[114px] rounded-lg" />
        </div>
      </div>

      <div className="rounded-xl bg-white text-gray-900 shadow-lg">
        <div className="p-6 pt-6">
          {/* Período y filtros */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-3 mb-6">
            <div className="lg:col-span-2">
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="lg:col-span-10">
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
          <RecordingsTableSkeleton />
        </div>
      </div>
    </div>
  )
}
