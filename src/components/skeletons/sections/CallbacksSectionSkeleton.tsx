import { Skeleton } from "../../ui/skeleton"
import { ButtonSkeleton } from "../parts"

/** Tarjeta de callback en skeleton (la misma que muestra pages/Callbacks.tsx mientras carga). */
export function CallbackCardSkeleton() {
  return (
    <div className="bg-white rounded-lg p-6 shadow-lg border border-slate-200">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 rounded-full" />
              <Skeleton className="h-5 w-44" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-52" />
          <Skeleton className="h-4 w-44" />
        </div>
        <div className="space-y-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3.5 w-1/3" />
          <Skeleton className="h-3.5 w-1/2" />
        </div>
      </div>
    </div>
  )
}

/** Callbacks: igual que pages/Callbacks.tsx mientras carga la lista. */
export function CallbacksSectionSkeleton() {
  return (
    <div className="p-8" aria-busy="true" aria-label="Cargando">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">
            Callbacks
          </h1>
          <p className="text-slate-600">Gestiona las llamadas de callback programadas</p>
        </div>
        <div className="flex items-center gap-3">
          <ButtonSkeleton width={144} />
          <ButtonSkeleton width={128} />
        </div>
      </div>

      {/* Información de la lista */}
      <div className="mb-6">
        <p className="text-slate-600">
          <Skeleton className="h-4 w-56 my-1" />
        </p>
      </div>

      {/* Filtros y búsqueda */}
      <div className="bg-white rounded-lg p-6 mb-6 shadow-lg border border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-[42px] w-full rounded-lg" />
          <Skeleton className="h-[42px] w-full rounded-lg" />
          <Skeleton className="h-[42px] w-full rounded-lg" />
        </div>
      </div>

      {/* Lista */}
      <div className="space-y-4">
        {Array.from({ length: 4 }, (_, i) => (
          <CallbackCardSkeleton key={i} />
        ))}
      </div>
    </div>
  )
}
