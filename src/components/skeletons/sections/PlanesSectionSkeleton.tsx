import type { ReactNode } from "react"
import { Skeleton, SkeletonTableRows } from "../../ui/skeleton"

function Card({ title, subtitle, className = "", children }: { title: string; subtitle: string; className?: string; children: ReactNode }) {
  return (
    <div className={`bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden ${className}`}>
      <div className="px-6 py-5 border-b border-slate-100">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <p className="text-sm text-slate-500 mt-1">{subtitle}</p>
      </div>
      <div className="px-6 py-6">{children}</div>
    </div>
  )
}

/**
 * Planes y facturación: igual que pages/Planes.tsx mientras carga (la página muestra el encabezado
 * y las tarjetas reales con skeleton adentro). "Planes disponibles" se ve mientras carga porque
 * todavía no se sabe si hay un plan activo.
 */
export function PlanesSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">
        Planes y facturación
      </h1>
      <p className="text-slate-600 mb-8">Gestiona tu suscripción y consulta tus facturas.</p>

      <Card title="Tu plan actual" subtitle="Estado de tu suscripción a la plataforma." className="mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2.5">
            <div className="flex items-center gap-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-52 shrink-0" />
        </div>
      </Card>

      <Card title="Planes disponibles" subtitle="Suscríbete al plan que mejor se adapte a tu uso." className="mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="rounded-lg border border-slate-200 p-5 flex flex-col">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-3.5 w-48 mt-2" />
              <div className="mt-4 space-y-2 flex-1">
                <Skeleton className="h-7 w-24" />
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3.5 w-36" />
              </div>
              <Skeleton className="h-10 w-full mt-5" />
            </div>
          ))}
        </div>
      </Card>

      <Card title="Historial de facturas" subtitle="Descarga tus facturas en PDF.">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4 font-semibold">Fecha</th>
                <th className="pb-3 pr-4 font-semibold">Número</th>
                <th className="pb-3 pr-4 font-semibold">Importe</th>
                <th className="pb-3 pr-4 font-semibold">Estado</th>
                <th className="pb-3 font-semibold text-right">Factura</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <SkeletonTableRows rows={3} cols={5} cellClassName="py-3 pr-4" rowClassName="bg-white" />
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
