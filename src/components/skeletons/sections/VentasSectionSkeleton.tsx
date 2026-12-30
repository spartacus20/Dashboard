import type { ComponentType } from "react"
import { BarChart3, Calculator, DollarSign, Percent, Phone, TrendingUp } from "lucide-react"
import { Skeleton } from "../../ui/skeleton"

type Icon = ComponentType<{ className?: string }>

const CARD = "rounded-xl border border-gray-200 bg-white text-gray-900 shadow-lg"

const MAIN_METRICS: [string, Icon, string, string][] = [
  ["Total de Llamadas", Phone, "text-blue-600", "Llamadas realizadas"],
  ["Total de Ventas", TrendingUp, "text-green-600", "Ventas completadas"],
  ["Tasa de Conversión", Percent, "text-purple-600", "Llamadas que se convierten"],
  ["ROI", BarChart3, "text-emerald-600", "Retorno de inversión"],
]

const MONEY_METRICS: [string, Icon, string, string][] = [
  ["Total Facturación", TrendingUp, "text-green-600", "Ingresos generados"],
  ["Total de Gasto", DollarSign, "text-red-600", "Gasto total en llamadas"],
  ["Coste por Venta", Calculator, "text-orange-600", "Costo promedio por venta"],
  ["Costo por Llamada", Phone, "text-indigo-600", "Costo promedio por llamada"],
]

const SUMMARY: [string, string[]][] = [
  ["Eficiencia de Llamadas", ["Llamadas realizadas:", "Ventas generadas:", "Tasa de conversión:"]],
  ["Análisis de Costos", ["Gasto total:", "Facturación total:", "Costo por llamada:"]],
  ["Rentabilidad", ["Beneficio neto:", "Margen de beneficio:"]],
]

function MetricRow({ items }: { items: [string, Icon, string, string][] }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {items.map(([title, Icon, color, detail]) => (
        <div key={title} className={CARD}>
          <div className="flex flex-row items-center justify-between space-y-1.5 p-6 pb-2">
            <h3 className="text-sm font-medium">{title}</h3>
            <Icon className={`w-4 h-4 ${color}`} />
          </div>
          <div className="p-6 pt-0">
            <div className="flex h-8 items-center">
              <Skeleton className="h-6 w-20" />
            </div>
            <p className="text-xs text-slate-600">{detail}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

// Gráfico de facturación o de ROI (components/dashboard/FacturacionChart y ROIChart), con el
// período por defecto (hoy): un solo total arriba del gráfico.
function ChartSkeleton({ icon: Icon, color, title, description, total }: { icon: Icon; color: string; title: string; description: string; total: string }) {
  return (
    <div className={`${CARD} w-full`}>
      <div className="flex flex-col space-y-1.5 p-6">
        <div className="flex items-center gap-2">
          <Icon className={`w-5 h-5 ${color}`} />
          <h3 className="text-lg font-semibold">{title}</h3>
        </div>
        <p className="text-sm text-gray-400">{description}</p>
      </div>
      <div className="p-6 pt-0">
        <div className="mb-4 grid gap-4 grid-cols-1">
          <div className="text-center">
            <div className="flex h-8 items-center justify-center">
              <Skeleton className="h-6 w-24" />
            </div>
            <p className="text-sm text-slate-600">{total}</p>
          </div>
        </div>
        <Skeleton className="h-[300px] w-full rounded-lg" />
      </div>
    </div>
  )
}

/** Ventas: igual que pages/Ventas.tsx mientras carga las métricas (la página usa este mismo esqueleto). */
export function VentasSectionSkeleton() {
  return (
    <div className="p-8 space-y-8" aria-busy="true" aria-label="Cargando">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">
            Análisis de Ventas
          </h2>
          <p className="text-slate-600">Métricas clave de rendimiento de ventas y conversión</p>
        </div>
        <Skeleton className="h-8 w-[130px] rounded-md" />
      </div>

      {/* Filtros de período */}
      <div className="mb-6 flex flex-wrap gap-4 items-center p-4 bg-slate-100 rounded-lg border border-slate-200">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-700">Período:</span>
          <Skeleton className="h-10 w-48" />
        </div>
        <Skeleton className="h-3 w-36" />
      </div>

      {/* Tarjetas de métricas */}
      <MetricRow items={MAIN_METRICS} />
      <MetricRow items={MONEY_METRICS} />

      {/* Gráficos de facturación y ROI */}
      <div className="space-y-6">
        <ChartSkeleton
          icon={TrendingUp}
          color="text-green-600"
          title="Facturación Total"
          description="Evolución de la facturación en el período seleccionado"
          total="Total facturado"
        />
        <ChartSkeleton
          icon={BarChart3}
          color="text-emerald-600"
          title="Retorno de Inversión (ROI)"
          description="Evolución del ROI en el período seleccionado"
          total="ROI promedio"
        />
      </div>

      {/* Resumen detallado */}
      <div className={CARD}>
        <div className="flex flex-col space-y-1.5 p-6">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            Resumen de Rendimiento
          </h3>
          <p className="text-sm text-gray-400">Análisis detallado de las métricas de ventas</p>
        </div>
        <div className="p-6 pt-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {SUMMARY.map(([heading, rows]) => (
              <div key={heading} className="space-y-4">
                <h4 className="font-semibold text-slate-800">{heading}</h4>
                <div className="space-y-2">
                  {rows.map((label) => (
                    <div key={label} className="flex items-center justify-between">
                      <span className="text-slate-600">{label}</span>
                      <Skeleton className="h-4 w-16" />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
