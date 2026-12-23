import { Skeleton, SkeletonTableRows } from "../../ui/skeleton"
import { ButtonSkeleton, SectionTitle } from "../parts"

/** Agentes del módulo frases_agentes: igual que pages/FrasesAgentes.tsx mientras carga la lista. */
export function FrasesAgentesSectionSkeleton() {
  return (
    <div className="p-8 space-y-5" aria-busy="true" aria-label="Cargando">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SectionTitle title="Agentes" subtitle="Selecciona un agente para editar lo que dice al empezar la llamada" />
        <ButtonSkeleton width={108} />
      </div>
      <div className="rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="bg-[#0a2a5a] px-5 py-3 flex items-center justify-between">
          <Skeleton className="h-4 w-20 bg-white/20" />
          <Skeleton className="h-[30px] w-56 rounded-lg bg-white/10" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-[#0d3060] text-white text-xs uppercase tracking-wider">
                <th className="px-5 py-3 text-left font-semibold">Nombre</th>
                <th className="px-5 py-3 text-left font-semibold">País</th>
                <th className="px-5 py-3 text-left font-semibold">Frases</th>
                <th className="px-5 py-3 text-left font-semibold whitespace-nowrap">Último cambio</th>
                <th className="px-5 py-3 text-center font-semibold w-32"></th>
              </tr>
            </thead>
            <tbody>
              <SkeletonTableRows rows={6} cols={5} />
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
