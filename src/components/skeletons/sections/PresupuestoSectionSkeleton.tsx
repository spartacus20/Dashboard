import type { ReactNode } from "react"
import { BarChart3, DollarSign, Euro, Phone, TrendingUp, Users } from "lucide-react"
import { Skeleton, SkeletonTableRows } from "../../ui/skeleton"
import { ButtonSkeleton } from "../parts"

const MONTH_NAMES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
]

// Tarjetas y columnas fijas de pages/Presupuesto.tsx (mismas claves, para respetar las ocultas).
const CARDS: { key: string; icon: ReactNode; label: string; accent?: boolean }[] = [
  { key: "gasto-usd", icon: <DollarSign className="w-4 h-4 text-green-500" />, label: "Gasto IA ($)" },
  { key: "gasto-eur", icon: <Euro className="w-4 h-4 text-blue-500" />, label: "Gasto IA (€)" },
  { key: "telefonia", icon: <Phone className="w-4 h-4 text-purple-500" />, label: "Total Telefonía" },
  { key: "gasto-total", icon: <BarChart3 className="w-4 h-4 text-orange-500" />, label: "Gasto Total (€)", accent: true },
  { key: "agendas", icon: <Users className="w-4 h-4 text-teal-500" />, label: "Total Agendas" },
  { key: "captadas", icon: <TrendingUp className="w-4 h-4 text-indigo-500" />, label: "Total Captadas" },
  { key: "media-agenda", icon: <Euro className="w-4 h-4 text-rose-500" />, label: "Media €/Agenda" },
  { key: "media-captada", icon: <Euro className="w-4 h-4 text-amber-500" />, label: "Media €/Captada" },
]

type Col = { key: string; label: ReactNode; borderLeft?: boolean }
const BASE_COLS: Col[] = [
  { key: "llamadas", label: "Llamadas" },
  { key: "llamadas-efectivas", label: "Contestadas" },
  { key: "minutos", label: "Minutos" },
  { key: "gasto-usd", label: "Gasto IA ($)" },
  { key: "gasto-eur", label: "Gasto IA (€)" },
  { key: "telefonia", label: <>Telefonía <span className="text-blue-300 font-normal">(editar)</span></> },
]
const B2_COLS: Col[] = [
  { key: "placas-por-fecha", label: "Placas", borderLeft: true },
  { key: "baterias-por-fecha", label: "Baterías" },
  { key: "total-agendado", label: "Total" },
  { key: "confirmadas", label: "Confirmadas" },
]
const B3_COLS: Col[] = [
  { key: "placas-generadas", label: "Placas", borderLeft: true },
  { key: "baterias-generadas", label: "Baterías" },
  { key: "total-captado", label: "Total" },
  { key: "citas-revisadas", label: "Revisadas" },
]

const NONE: ReadonlySet<string> = new Set()

/** Tarjetas de resumen mientras carga (títulos reales, importes en skeleton). */
export function PresupuestoCardsSkeleton({ hidden = NONE }: { hidden?: ReadonlySet<string> }) {
  const cards = CARDS.filter((c) => !hidden.has(c.key))
  return (
    <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cards.length}, 1fr)` }} aria-busy="true" aria-label="Cargando">
      {cards.map((c) => (
        <div
          key={c.key}
          className={`rounded-xl border shadow-lg ${c.accent ? "border-[#0a2a5a] bg-[#0a2a5a] text-white shadow-md" : "border-gray-200 bg-white text-gray-900"}`}
        >
          <div className="pt-4 pb-4 px-4">
            <div className="flex items-center gap-1.5 mb-1">
              {c.icon}
              <span className={`text-[10px] font-medium uppercase tracking-wide ${c.accent ? "text-blue-200" : "text-gray-500"}`}>{c.label}</span>
            </div>
            <Skeleton className={`h-6 w-20 mx-auto ${c.accent ? "bg-white/20" : ""}`} />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Tabla diaria mientras carga (encabezados reales, filas en skeleton). */
export function PresupuestoTableSkeleton({ hidden = NONE }: { hidden?: ReadonlySet<string> }) {
  const base = BASE_COLS.filter((c) => !hidden.has(c.key))
  const b2 = B2_COLS.filter((c) => !hidden.has(c.key))
  const b3 = B3_COLS.filter((c) => !hidden.has(c.key))
  const th = (c: Col) => (
    <th
      key={c.key}
      className={`px-3 py-3 text-center font-semibold whitespace-nowrap${c.borderLeft ? " border-l-2 border-blue-400/40" : ""}`}
    >
      <div className="flex items-center justify-center gap-1">
        <span>{c.label}</span>
        <span className="w-4 h-4 flex-shrink-0" />
      </div>
    </th>
  )
  return (
    <div className="rounded-xl border border-gray-200 shadow-sm overflow-hidden" aria-busy="true" aria-label="Cargando">
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse min-w-max">
          <thead>
            <tr className="bg-[#081f47] text-white text-[9px] uppercase tracking-wider">
              <th colSpan={2 + base.length} className="bg-[#081f47] border-b border-[#1a3570]" />
              {b2.length > 0 && (
                <th colSpan={b2.length} className="px-3 py-1.5 text-center font-bold border-l-2 border-blue-400/50 bg-[#0d3060]">
                  Agendado <span className="text-blue-300 font-normal normal-case tracking-normal">/ fecha cita</span>
                </th>
              )}
              {b3.length > 0 && (
                <th colSpan={b3.length} className="px-3 py-1.5 text-center font-bold border-l-2 border-blue-400/50 bg-[#0a2a55]">
                  Captado <span className="text-blue-300 font-normal normal-case tracking-normal">/ generado ese día</span>
                </th>
              )}
            </tr>
            <tr className="bg-[#0a2a5a] text-white text-xs">
              <th className="px-3 py-3 text-left font-semibold whitespace-nowrap w-20"></th>
              <th className="px-3 py-3 text-center font-semibold whitespace-nowrap">Fecha</th>
              {base.map(th)}
              {b2.map(th)}
              {b3.map(th)}
            </tr>
          </thead>
          <tbody>
            <SkeletonTableRows rows={10} cols={2 + base.length + b2.length + b3.length} cellClassName="px-3 py-2.5" />
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Presupuesto: igual que pages/Presupuesto.tsx mientras carga el mes actual. */
export function PresupuestoSectionSkeleton() {
  const now = new Date()
  const monthLabel = `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`
  return (
    <div className="p-8 space-y-6" aria-busy="true" aria-label="Cargando">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800">Presupuesto</h1>
          <p className="text-sm text-gray-500 mt-1">Costes de llamadas · {monthLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-[34px] w-[34px] rounded-lg" />
          <span className="text-sm font-semibold w-40 text-center">{monthLabel}</span>
          <Skeleton className="h-[34px] w-[34px] rounded-lg" />
          <ButtonSkeleton width={112} className="ml-2 h-[38px]" />
          <Skeleton className="ml-1 h-[34px] w-[104px] rounded-lg" />
        </div>
      </div>
      <PresupuestoCardsSkeleton />
      <PresupuestoTableSkeleton />
    </div>
  )
}
