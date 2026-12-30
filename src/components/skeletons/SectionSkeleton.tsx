import type { ComponentType } from "react"
import { PageSkeleton } from "../ui/skeleton"
import { AgendasSectionSkeleton } from "./sections/AgendasSectionSkeleton"
import { AgentesSectionSkeleton } from "./sections/AgentesSectionSkeleton"
import { CallbacksSectionSkeleton } from "./sections/CallbacksSectionSkeleton"
import { CampaignSectionSkeleton } from "./sections/CampaignSectionSkeleton"
import { ConfiguracionSectionSkeleton } from "./sections/ConfiguracionSectionSkeleton"
import { CreditosSectionSkeleton } from "./sections/CreditosSectionSkeleton"
import { DashboardSectionSkeleton } from "./sections/DashboardSectionSkeleton"
import { FrasesAgentesSectionSkeleton } from "./sections/FrasesAgentesSectionSkeleton"
import { InteresadosSectionSkeleton } from "./sections/InteresadosSectionSkeleton"
import { LanzamientoSectionSkeleton } from "./sections/LanzamientoSectionSkeleton"
import { LanzamientoV2SectionSkeleton } from "./sections/LanzamientoV2SectionSkeleton"
import { NoLlamarSectionSkeleton } from "./sections/NoLlamarSectionSkeleton"
import { PhonesSectionSkeleton } from "./sections/PhonesSectionSkeleton"
import { PlanesSectionSkeleton } from "./sections/PlanesSectionSkeleton"
import { PresupuestoSectionSkeleton } from "./sections/PresupuestoSectionSkeleton"
import { RecordingsSectionSkeleton } from "./sections/RecordingsSectionSkeleton"
import { RecoveriesSectionSkeleton } from "./sections/RecoveriesSectionSkeleton"
import { SeguimientosSectionSkeleton } from "./sections/SeguimientosSectionSkeleton"
import { SoporteIASectionSkeleton } from "./sections/SoporteIASectionSkeleton"
import { TicketsSectionSkeleton } from "./sections/TicketsSectionSkeleton"
import { VentasSectionSkeleton } from "./sections/VentasSectionSkeleton"

// Esqueleto de cada sección (id de lib/dashboardRoute → componente). Se muestra mientras baja el
// código de la sección y en la entrada a la app; tiene la misma forma que la sección cargando.
const SECTIONS: Record<string, ComponentType> = {
  dashboard: DashboardSectionSkeleton,
  recordings: RecordingsSectionSkeleton,
  phones: PhonesSectionSkeleton,
  agendas: AgendasSectionSkeleton,
  callbacks: CallbacksSectionSkeleton,
  campaign: CampaignSectionSkeleton,
  ventas: VentasSectionSkeleton,
  lanzamiento: LanzamientoSectionSkeleton,
  "lanzamiento-v2": LanzamientoV2SectionSkeleton,
  "no-llamar": NoLlamarSectionSkeleton,
  tickets: TicketsSectionSkeleton,
  recoveries: RecoveriesSectionSkeleton,
  interesados: InteresadosSectionSkeleton,
  "soporte-ia": SoporteIASectionSkeleton,
  presupuesto: PresupuestoSectionSkeleton,
  seguimientos: SeguimientosSectionSkeleton,
  agentes: AgentesSectionSkeleton,
  "frases-agentes": FrasesAgentesSectionSkeleton,
  configuracion: ConfiguracionSectionSkeleton,
  planes: PlanesSectionSkeleton,
  creditos: CreditosSectionSkeleton,
}

export function SectionSkeleton({ page }: { page: string | null | undefined }) {
  const Section = (page && SECTIONS[page]) || PageSkeleton
  return <Section />
}

