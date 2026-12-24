import type { ComponentType } from "react"
import { Activity, Ban, Download, Globe, Link, MousePointer, Phone, PhoneCall, PhoneOff, TrendingUp } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "../../ui/card"
import { Skeleton } from "../../ui/skeleton"

type Icon = ComponentType<{ className?: string }>

const SUMMARY: [string, string][] = [
  ["Tasa de Contestación", "bg-green-50"],
  ["Enlaces Enviados (únicos)", "bg-blue-50"],
  ["Tasa de Clicks", "bg-purple-50"],
]

// [título, ícono, color, fondo del ícono, se puede descargar]
const METRICS: [string, Icon, string, string, boolean][] = [
  ["Total Llamadas", Phone, "text-blue-600", "bg-blue-100", false],
  ["Llamadas Contestadas", PhoneCall, "text-green-600", "bg-green-100", false],
  ["Llamadas Fallidas", PhoneOff, "text-red-600", "bg-red-100", false],
  ["Enlaces Enviados (únicos)", Link, "text-blue-600", "bg-blue-100", true],
  ["Clicks Totales", MousePointer, "text-purple-600", "bg-purple-100", true],
  ["No Llamar", Ban, "text-orange-600", "bg-orange-100", false],
]

const COUNTRY_ROWS = ["Llamadas:", "Contestadas:", "Fallidas:", "Enlaces:", "Clicks:", "No Llamar:"]

function CountryCardSkeleton() {
  return (
    <div className="flex-shrink-0 w-[300px]">
      <Card>
        <CardHeader>
          <div className="flex h-7 items-center gap-2">
            <Skeleton className="h-6 w-6 rounded-full" />
            <Skeleton className="h-5 w-28" />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 text-sm">
            {COUNTRY_ROWS.map((label) => (
              <div key={label} className="flex items-center justify-between">
                <span className="text-gray-600">{label}</span>
                <Skeleton className="h-3.5 w-12" />
              </div>
            ))}
          </div>
          <div className="space-y-2">
            {["Tasa de Contestación", "Tasa de Clicks"].map((label) => (
              <div key={label}>
                <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                  <span>{label}</span>
                  <Skeleton className="h-3 w-10" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/**
 * Métricas de Lanzamiento cargando (debajo del encabezado): resumen, 6 tarjetas, métricas por país
 * y funnel. pages/Lanzamiento.tsx lo usa en su carga.
 */
export function LanzamientoMetricsSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando">
      {/* Resumen de rendimiento */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Resumen de Rendimiento
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {SUMMARY.map(([label, bg]) => (
              <div key={label} className={`text-center p-4 rounded-lg ${bg}`}>
                <div className="flex h-8 items-center justify-center">
                  <Skeleton className="h-6 w-16" />
                </div>
                <div className="text-sm text-gray-600">{label}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tarjetas de métricas */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {METRICS.map(([title, Icon, color, bg, download]) => (
          <Card key={title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">{title}</CardTitle>
              <div className={`p-2 rounded-full ${bg}`}>
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex h-8 items-center">
                <Skeleton className="h-6 w-16" />
              </div>
              {download && (
                <p className="text-xs text-purple-500 mt-1 flex items-center gap-1">
                  <Download className="h-3 w-3" /> Click para descargar
                </p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Métricas por país (Top 5 por defecto) */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Globe className="h-6 w-6" />
            Métricas por País
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <Skeleton className="h-[38px] w-[200px]" />
            <Skeleton className="h-8 w-[136px]" />
            <Skeleton className="h-8 w-[118px]" />
          </div>
        </div>
        <div className="relative flex items-center gap-2">
          <Skeleton className="h-[38px] w-[38px] shrink-0 rounded-full" />
          <div className="w-full max-w-[calc(340px*3+24*2)] overflow-hidden">
            <div className="flex gap-6 pb-2">
              {Array.from({ length: 5 }, (_, i) => (
                <CountryCardSkeleton key={i} />
              ))}
            </div>
          </div>
          <Skeleton className="h-[38px] w-[38px] shrink-0 rounded-full" />
        </div>
      </div>

      {/* Filtros de funnel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Filtros de Funnel (Links → Clicks → Asistencia)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3 items-end">
            {["Región", "País (Webinar)"].map((label) => (
              <div key={label}>
                <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
            <div className="flex justify-end">
              <Skeleton className="h-9 w-full md:w-[190px]" />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Funnel de conversión */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Funnel Links → Clicks → Asistencia
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-1 max-w-xl mx-auto mb-6">
            {["w-full", "w-[92%]", "w-[84%]"].map((w) => (
              <Skeleton key={w} className={`${w} h-14 rounded-lg`} />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

/** Lanzamiento: igual que pages/Lanzamiento.tsx mientras carga las métricas del día. */
export function LanzamientoSectionSkeleton() {
  return (
    <div className="p-8 space-y-6" aria-busy="true" aria-label="Cargando">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800">Lanzamiento</h1>
          <p className="text-muted-foreground">Métricas de campañas de lanzamiento</p>
        </div>
        {/* Hoy, Personalizado y refrescar */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-[52px]" />
          <Skeleton className="h-8 w-[118px]" />
          <Skeleton className="h-8 w-10" />
        </div>
      </div>
      <LanzamientoMetricsSkeleton />
    </div>
  )
}
