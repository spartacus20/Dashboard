import type { HTMLAttributes } from "react"
import { cn } from "../../lib/utils"

// Skeletons: lo que se muestra mientras carga una sección, con la forma de lo que va a aparecer
// (en vez de un spinner o un "Cargando…"). Los spinners quedan solo en botones y acciones.

// Es un <span> con display block para poder usarlo en cualquier lugar (dentro de <p>, <h3>,
// botones o celdas) sin romper el HTML; para usarlo en línea, className="inline-block".
function Skeleton({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span aria-hidden="true" className={cn("block animate-pulse rounded-md bg-slate-200", className)} {...props} />
}

// Anchos que se van alternando para que las filas no se vean todas iguales.
const WIDTHS = ["w-3/4", "w-1/2", "w-2/3", "w-5/6", "w-2/5", "w-3/5"]

/**
 * Filas de skeleton para meter dentro del <tbody> de una tabla que ya existe
 * (así se ven los encabezados reales mientras carga).
 */
function SkeletonTableRows({
  rows = 6,
  cols,
  cellClassName = "px-5 py-3.5",
  rowClassName,
}: {
  rows?: number
  cols: number
  cellClassName?: string
  rowClassName?: string
}) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} className={cn("border-b border-gray-100", r % 2 ? "bg-gray-50/50" : "bg-white", rowClassName)}>
          {Array.from({ length: cols }, (_, c) => (
            <td key={c} className={cellClassName}>
              <Skeleton className={cn("h-3.5", WIDTHS[(r + c) % WIDTHS.length])} />
            </td>
          ))}
        </tr>
      ))}
    </>
  )
}

/** Tabla entera de skeleton (encabezados incluidos), para cuando la tabla no existe hasta que carga. */
function SkeletonTable({
  columns,
  rows = 6,
  className,
}: {
  /** Encabezados reales o, si no se conocen, la cantidad de columnas. */
  columns: string[] | number
  rows?: number
  className?: string
}) {
  const headers = typeof columns === "number" ? Array.from({ length: columns }, () => "") : columns
  return (
    <div className={cn("rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {headers.map((h, i) => (
                <th key={i} className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                  {h || <Skeleton className="h-3 w-16" />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <SkeletonTableRows rows={rows} cols={headers.length} />
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Tarjetas de métricas (título, número y detalle). */
function SkeletonStatCards({ count = 4, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-4", className)}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-3">
          <Skeleton className="h-3.5 w-1/2" />
          <Skeleton className="h-7 w-1/3" />
          <Skeleton className="h-3 w-2/3" />
        </div>
      ))}
    </div>
  )
}

/** Bloque de gráfico (título + área). */
function SkeletonChart({ height = 280, className }: { height?: number; className?: string }) {
  return (
    <div className={cn("rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-4", className)}>
      <div className="space-y-2">
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-1/2" />
      </div>
      <Skeleton className="w-full rounded-lg" style={{ height }} />
    </div>
  )
}

/** Lista de ítems (icono + dos líneas + acción), para listas que no son tablas. */
function SkeletonList({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("divide-y divide-gray-100", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3 py-3">
          <Skeleton className="h-8 w-8 shrink-0 rounded-lg" />
          <div className="flex-1 space-y-2">
            <Skeleton className={cn("h-3.5", WIDTHS[i % WIDTHS.length])} />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-7 w-20 shrink-0" />
        </div>
      ))}
    </div>
  )
}

/** Líneas de texto (para el cuerpo de un panel o modal). */
function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2.5", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-2/5" : WIDTHS[i % WIDTHS.length])} />
      ))}
    </div>
  )
}

/** Sección genérica (título, tarjetas y tabla): para la carga de una página entera. */
function PageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("p-8 space-y-5", className)} aria-busy="true" aria-label="Cargando">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-9 w-28 rounded-lg" />
      </div>
      <SkeletonStatCards />
      <SkeletonTable columns={5} rows={6} />
    </div>
  )
}

export { Skeleton, SkeletonTableRows, SkeletonTable, SkeletonStatCards, SkeletonChart, SkeletonList, SkeletonText, PageSkeleton }
