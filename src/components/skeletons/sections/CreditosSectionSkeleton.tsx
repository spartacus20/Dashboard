import type { ReactNode } from "react"
import { CalendarClock, Receipt, Repeat, TrendingDown, Wallet, Zap } from "lucide-react"
import { Skeleton, SkeletonTableRows } from "../../ui/skeleton"
import { ButtonSkeleton } from "../parts"

// Tarjetas de arriba (mismos títulos e íconos que StatCard en pages/Creditos.tsx).
const STATS: { icon: ReactNode; title: string; value: string; hint?: boolean; badge?: ReactNode }[] = [
  {
    icon: <Wallet className="h-4 w-4" />,
    title: "Saldo disponible",
    value: "h-9 w-28",
    hint: true,
    badge: <span className="rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700">En vivo</span>,
  },
  { icon: <TrendingDown className="h-4 w-4" />, title: "Créditos usados", value: "h-9 w-20", hint: true },
  { icon: <Repeat className="h-4 w-4" />, title: "Recarga automática", value: "h-5 w-44" },
  { icon: <CalendarClock className="h-4 w-4" />, title: "Próxima renovación", value: "h-9 w-32" },
]

const RANGES = ["Hoy", "30 días", "90 días"]

const INVOICE_COLUMNS: { label: string; className: string }[] = [
  { label: "Fecha", className: "px-6" },
  { label: "Concepto", className: "px-3" },
  { label: "Importe", className: "px-3 text-right" },
  { label: "Comisión", className: "px-3 text-right" },
  { label: "Total", className: "px-3 text-right" },
  { label: "Estado", className: "px-3" },
  { label: "Tipo", className: "px-3" },
  { label: "Factura", className: "px-6" },
]

/** Barras de "Distribución del consumo por tipo" (las mismas que muestra la página mientras carga el consumo). */
function UsageBars() {
  return (
    <>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-44" />
          </div>
          <Skeleton className="h-2.5 rounded-full" />
        </div>
      ))}
    </>
  )
}

function SelectField({ label }: { label: string }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      <Skeleton className="h-[42px] w-full rounded-lg" />
    </div>
  )
}

/** Créditos: igual que pages/Creditos.tsx mientras carga el saldo (la página usa este mismo componente). */
export function CreditosSectionSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8" aria-busy="true" aria-label="Cargando">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Créditos</h1>
          <p className="text-sm text-slate-500">Cada llamada descuenta créditos según su duración.</p>
        </div>
        <ButtonSkeleton width={176} className="rounded-md" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium text-slate-500">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-500">{s.icon}</span>
                {s.title}
              </span>
              {s.badge}
            </div>
            <div className="mt-3">
              <Skeleton className={s.value} />
            </div>
            {s.hint && <Skeleton className="mt-1 h-3 w-36" />}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {RANGES.map((r) => (
            <span
              key={r}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${r === "30 días" ? "bg-orange-500 text-white" : "text-slate-600"}`}
            >
              {r}
            </span>
          ))}
        </div>
        <ButtonSkeleton width={136} className="rounded-md" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Zap className="h-5 w-5 text-orange-500" />
            Distribución del consumo por tipo
          </h3>
          <Skeleton className="mt-1 h-3.5 w-56" />
          <div className="mt-5 space-y-4">
            <UsageBars />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Recarga automática</h3>
              <p className="text-sm text-slate-500">Recarga tus créditos sin cortes</p>
            </div>
            <Skeleton className="h-6 w-16 shrink-0 rounded-full" />
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <SelectField label="Recargar cuando el saldo llegue a" />
            <SelectField label="Cantidad a recargar" />
          </div>
          <Skeleton className="mt-3 h-4 w-4/5" />
          <div className="mt-4 flex flex-wrap gap-2">
            <ButtonSkeleton width={160} className="rounded-md" />
            <ButtonSkeleton width={104} className="rounded-md" />
          </div>
          <div className="mt-5 rounded-xl bg-slate-50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-slate-800">Aviso de saldo bajo</p>
                <p className="mt-0.5 text-sm text-slate-500">Te avisamos por email antes de quedarte sin créditos.</p>
              </div>
              <Skeleton className="h-6 w-11 shrink-0 rounded-full" />
            </div>
            <div className="mt-3">
              <SelectField label="Avisar al bajar de" />
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-2 px-6 py-5 border-b border-slate-100">
          <Receipt className="w-5 h-5 text-orange-500" />
          <h3 className="text-lg font-semibold text-slate-900">Historial de facturas</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                {INVOICE_COLUMNS.map((c) => (
                  <th key={c.label} className={`${c.className} py-3 font-medium`}>{c.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <SkeletonTableRows rows={5} cols={INVOICE_COLUMNS.length} cellClassName="px-4 py-3.5" rowClassName="bg-white" />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
