import type { ReactNode } from "react"
import { cn } from "../../lib/utils"
import { Skeleton } from "../ui/skeleton"

// Partes comunes de los esqueletos de sección (sections/*). Cada sección tiene su esqueleto con
// la misma forma que se ve al abrirla, para que al terminar de cargar no cambie nada de lugar.

/** Título real de la sección (mismo estilo que los h1 de las páginas) y subtítulo. */
export function SectionTitle({
  title,
  subtitle,
  className,
  titleClassName = "text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800",
}: {
  title: ReactNode
  /** Texto real del subtítulo; si es un número, una barra de ese ancho en px; null = sin subtítulo. */
  subtitle?: ReactNode | number | null
  className?: string
  titleClassName?: string
}) {
  return (
    <div className={className}>
      <h1 className={titleClassName}>{title}</h1>
      {typeof subtitle === "number" ? (
        <Skeleton className="mt-1.5 h-4" style={{ width: subtitle }} />
      ) : subtitle ? (
        <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>
      ) : null}
    </div>
  )
}

/** Botón (o control) en skeleton, del ancho dado en px. */
export function ButtonSkeleton({ width = 112, className }: { width?: number; className?: string }) {
  return <Skeleton className={cn("h-9 rounded-lg", className)} style={{ width }} />
}
