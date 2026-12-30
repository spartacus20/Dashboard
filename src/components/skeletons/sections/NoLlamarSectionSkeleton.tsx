import { AlertCircle, Calendar, Filter, PhoneOff } from "lucide-react"
import { Skeleton, SkeletonTableRows } from "../../ui/skeleton"

const MONTHS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]

/** Fecha de hoy como la muestra la tarjeta "Período activo" (el período por defecto es Hoy). */
function todayLabel() {
  const d = new Date()
  return `${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

const HEADERS = ["ID", "Teléfono", "Nombre", "Campaña", "Región", "Fecha Creación"]

/** No Llamar: igual que pages/NoLlamar.tsx mientras carga los registros (período Hoy). */
export function NoLlamarSectionSkeleton() {
  return (
    <div className="p-8 space-y-6" aria-busy="true" aria-label="Cargando">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 flex items-center gap-2">
            No Llamar
          </h1>
          <p className="text-muted-foreground">Registros de personas que no desean ser contactadas</p>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-[34px] w-[112px] rounded-lg" />
          <Skeleton className="h-[34px] w-[132px] rounded-lg" />
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white text-gray-900 shadow-lg">
          <div className="flex flex-row items-center justify-between space-y-0 p-6 pb-2">
            <h3 className="text-sm font-medium">Total en período</h3>
            <AlertCircle className="h-4 w-4 text-blue-600" />
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">
              <Skeleton className="h-8 w-20" />
            </div>
            <p className="text-xs text-muted-foreground">Hoy</p>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white text-gray-900 shadow-lg">
          <div className="flex flex-row items-center justify-between space-y-0 p-6 pb-2">
            <h3 className="text-sm font-medium">Período activo</h3>
            <Calendar className="h-4 w-4 text-purple-600" />
          </div>
          <div className="p-6 pt-0">
            <div className="text-lg font-bold text-purple-600">Hoy</div>
            <p className="text-xs text-muted-foreground">{todayLabel()}</p>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white text-gray-900 shadow-lg">
          <div className="flex flex-row items-center justify-between space-y-0 p-6 pb-2">
            <h3 className="text-sm font-medium">Promedio por hora</h3>
            <PhoneOff className="h-4 w-4 text-orange-500" />
          </div>
          <div className="p-6 pt-0">
            <div className="text-2xl font-bold">
              <Skeleton className="h-8 w-24" />
            </div>
            <p className="text-xs text-muted-foreground">
              <Skeleton className="mt-1 h-3 w-28" />
            </p>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-xl border border-gray-200 bg-white text-gray-900 shadow-lg">
        <div className="flex flex-col space-y-1.5 p-6 bg-gray-50 border-b border-gray-200">
          <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-700">
            <Filter className="h-5 w-5 text-blue-600" />
            Filtros de Búsqueda
          </h3>
        </div>
        <div className="p-6 pt-0 bg-white">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Período</label>
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">Buscar</label>
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabla de registros */}
      <div className="rounded-xl border border-gray-200 bg-white text-gray-900 shadow-lg">
        <div className="flex flex-col space-y-1.5 p-6">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <PhoneOff className="h-5 w-5" />
            Registros de No Llamar
          </h3>
        </div>
        <div className="p-6 pt-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  {HEADERS.map((h) => (
                    <th key={h} className="text-left p-3 font-medium text-gray-600">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <SkeletonTableRows rows={8} cols={6} cellClassName="p-3" rowClassName="bg-white" />
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
