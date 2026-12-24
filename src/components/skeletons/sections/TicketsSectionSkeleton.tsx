import { ClipboardList } from "lucide-react"
import { Skeleton } from "../../ui/skeleton"
import { ButtonSkeleton } from "../parts"

/** Tickets de mentira mientras carga la lista (misma forma que los reales). */
export function TicketsListSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4 p-5">
          <div className="flex-1 w-full space-y-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-6 w-24 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-3/4" />
            <Skeleton className="h-3 w-36" />
          </div>
          <div className="flex gap-2 shrink-0">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Tickets: igual que pages/Tickets.tsx mientras carga la lista. */
export function TicketsSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">Tickets</h2>
        <p className="text-slate-600">Reporta errores o incidencias que hayas detectado</p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-end gap-4 mb-6">
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <ButtonSkeleton width={124} className="rounded-md" />
          <ButtonSkeleton width={128} className="rounded-md" />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg border border-slate-200">
        <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-slate-50 to-blue-50">
          <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-[#7f19e6]" />
            Tus tickets (<Skeleton className="inline-block h-4 w-6 align-middle" />)
          </h3>
        </div>
        <div className="p-6 space-y-4">
          <TicketsListSkeleton />
        </div>
      </div>
    </div>
  )
}
