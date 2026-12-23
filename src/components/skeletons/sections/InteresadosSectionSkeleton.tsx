import { Skeleton } from "../../ui/skeleton"
import { ButtonSkeleton } from "../parts"

const CARDS = [
  { title: "Agendas", hint: "Solicitud expresa del contacto", border: "border-l-blue-500" },
  { title: "Cualificados", hint: "Listos para agendar", border: "border-l-emerald-500" },
  { title: "No cualificados", hint: "Con motivo de descarte", border: "border-l-orange-500" },
  { title: "No llamar", hint: "Clientes que no quieren recibir llamadas", border: "border-l-slate-400" },
]

const TABS = ["Todos", "Agendados", "Cualificados", "No cualificados", "No llamar"]

/** Tarjetas de interesados de mentira mientras carga la lista (misma forma que las reales). */
export function InteresadosListSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="bg-white border border-slate-200 shadow-md shadow-slate-100/60 rounded-2xl p-5">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
            <div className="flex items-start gap-4">
              <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />
              <div className="space-y-2 pt-1">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="h-3.5 w-64" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-14 rounded-full" />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-28" />
            </div>
            <div className="md:col-span-2 space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-8 w-44 rounded-lg" />
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Skeleton className="h-3 w-56" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Interesados: igual que pages/Interesados.tsx mientras carga (pestaña «Todos», período «Hoy»). */
export function InteresadosSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-1">Interesados</h2>
        <p className="text-slate-500 text-sm">Llamadas efectivas con sentimiento positivo captadas por el agente</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {CARDS.map((c) => (
          <div key={c.title} className={`bg-white rounded-2xl border-l-4 ${c.border} border border-slate-200 shadow-sm p-5`}>
            <p className="text-sm font-semibold text-slate-600 mb-2">{c.title}</p>
            <Skeleton className="h-8 w-16" />
            <p className="text-sm text-slate-400 mt-1">{c.hint}</p>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-white text-gray-900 shadow-lg">
        <div className="flex flex-col space-y-1.5 p-6 border-b border-slate-200 pb-4 bg-gradient-to-r from-slate-50 to-blue-50">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h3 className="text-lg font-semibold text-slate-800">Interesados</h3>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <ButtonSkeleton width={124} className="rounded-md" />
              <ButtonSkeleton width={158} className="rounded-md" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {TABS.map((label, i) => (
              <span
                key={label}
                className={`px-4 py-1.5 rounded-full text-sm font-semibold border ${
                  i === 0 ? "bg-slate-800 text-white border-slate-800" : "bg-white text-slate-600 border-slate-200"
                }`}
              >
                {label}
              </span>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 items-end">
            <div className="flex flex-col min-w-[200px]">
              <span className="text-[10px] uppercase font-bold text-slate-400 mb-1">Período</span>
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
            <div className="flex flex-col min-w-[160px]">
              <span className="text-[10px] uppercase font-bold text-slate-400 mb-1">Teléfono</span>
              <Skeleton className="h-[38px] w-full rounded-lg" />
            </div>
            <Skeleton className="h-[38px] w-40 rounded-lg" />
            <ButtonSkeleton width={104} />
          </div>
        </div>

        <div className="p-6">
          <InteresadosListSkeleton />
        </div>
      </div>
    </div>
  )
}
