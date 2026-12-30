import { Skeleton, SkeletonTableRows } from "../../ui/skeleton"
import { ButtonSkeleton } from "../parts"

// Anchos (px) de las columnas de la pestaña Incidencias, en el orden de la tabla real
// (SOPORTE_IA_COLUMNA_WIDTHS de services/api/soporteIA, copiados para no sumar ese módulo al bundle).
const COLUMN_WIDTHS = [68, 320, 150, 80, 150, 150, 100, 88, 180]

const TAB = "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px opacity-50"

/** Soporte IA: igual que pages/SoporteIA.tsx al abrir (pestaña Incidencias, página 1, cargando). */
export function SoporteIASectionSkeleton() {
  return (
    <div className="p-8 w-full min-w-0" aria-busy="true" aria-label="Cargando">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4 min-w-0">
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800">Soporte IA</h1>
          <p className="text-sm text-gray-600 mt-1">Incidencias: pulsa una fila para el motivo y el detalle completo.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <span className="text-sm text-gray-600">Página 1</span>
          <Skeleton className="h-8 w-[88px] rounded-md" />
          <Skeleton className="h-8 w-[92px] rounded-md" />
          <ButtonSkeleton width={118} className="rounded-md" />
        </div>
      </div>

      <div className="mb-4 flex w-full min-w-0 border-b border-gray-200">
        <span className={`${TAB} border-slate-700 text-slate-900`}>Incidencias</span>
        <span className={`${TAB} border-transparent text-gray-500`}>Clientes</span>
      </div>

      <div className="w-full min-w-0 max-w-full rounded-sm border border-gray-200 bg-white shadow-sm">
        <div className="relative w-full min-w-0 max-w-full overflow-x-auto [scrollbar-gutter:stable] min-h-[220px]">
          <table className="w-full min-w-0 table-fixed border-collapse text-left text-sm">
            <colgroup>
              {COLUMN_WIDTHS.map((w, i) => (
                <col key={i} style={{ width: w }} />
              ))}
            </colgroup>
            <thead>
              <tr className="bg-slate-700 text-white">
                {COLUMN_WIDTHS.map((_, i) => (
                  <th key={i} className="bg-slate-700 border-b border-slate-600/80 px-2 py-2.5 font-semibold text-xs">
                    <Skeleton className="h-4 w-3/4 bg-white/20" />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <SkeletonTableRows
                rows={8}
                cols={COLUMN_WIDTHS.length}
                cellClassName="px-2 py-2.5 border-b border-gray-100"
                rowClassName="border-gray-200"
              />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
