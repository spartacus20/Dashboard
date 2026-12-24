import type { CSSProperties, ReactNode } from "react"
import { Activity, Download, Link as LinkIcon, MousePointer, Phone, PhoneCall } from "lucide-react"
import { Skeleton } from "../../ui/skeleton"

// Mismos estilos que pages/LanzamientoV2.tsx.
const FONT_SANS = "'IBM Plex Sans', system-ui, -apple-system, sans-serif"
const FONT_MONO = "'IBM Plex Mono', ui-monospace, monospace"
const NAVY = "#0F1E3D"
const MUTED = "#7C8BA5"
const RED = "#EF4444"
const GREEN = "#16A34A"
const BORDER = "#E7ECF3"

const card: CSSProperties = { background: "#fff", border: `1px solid ${BORDER}`, borderRadius: 16 }
const kpiLabel: CSSProperties = { font: `600 10px/1 ${FONT_MONO}`, letterSpacing: ".12em", textTransform: "uppercase" }
const cardTitle: CSSProperties = { fontWeight: 700, fontSize: 15 }
const chartTitle: CSSProperties = { fontWeight: 700, fontSize: 17 }
const chartSub: CSSProperties = { fontSize: 13, color: MUTED, marginTop: 3 }

// [etiqueta, ícono, detalle (null = se puede descargar)]
const KPIS: [string, ReactNode, string | null][] = [
  ["Llamadas totales", <Phone size={14} color={MUTED} />, "llamadas realizadas en el período"],
  ["Llamadas efectivas", <PhoneCall size={14} color={MUTED} />, "contestadas en el período"],
  ["Clicks de asistencia", <MousePointer size={14} color={MUTED} />, null],
  ["Enlaces enviados", <LinkIcon size={14} color={MUTED} />, null],
]

function KpiSkeleton({ label, icon, sub }: { label: string; icon: ReactNode; sub: string | null }) {
  return (
    <div style={{ flex: 1, minWidth: 180, ...card, ...(sub === null ? { borderColor: "#C9BCF3" } : {}), padding: "18px 20px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ ...kpiLabel, color: MUTED }}>{label}</span>
        {icon}
      </div>
      <Skeleton className="w-20" style={{ height: 28, marginTop: 12 }} />
      {sub === null ? (
        <div style={{ fontSize: 11.5, color: "#7C4DFF", marginTop: 8, display: "flex", alignItems: "center", gap: 5 }}>
          <Download size={12} /> Click para descargar
        </div>
      ) : (
        <div style={{ fontSize: 12, color: MUTED, marginTop: 8 }}>{sub}</div>
      )}
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 6, color: "#4A5A75" }}>
      <span style={{ width: 11, height: 11, borderRadius: 3, background: color }} />
      {label}
    </span>
  )
}

/**
 * Tablero de Lanzamiento v2 cargando (debajo del encabezado): KPIs, gráfico por hora, mapa +
 * países y la fila de abajo. pages/LanzamientoV2.tsx lo usa en su carga.
 */
export function LanzamientoV2BoardSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando">
      {/* KPIs */}
      <div style={{ display: "flex", gap: 14, marginBottom: 20, flexWrap: "wrap" }}>
        {KPIS.map(([label, icon, sub]) => (
          <KpiSkeleton key={label} label={label} icon={icon} sub={sub} />
        ))}
        <div style={{ flex: 1, minWidth: 180, background: NAVY, borderRadius: 16, padding: "18px 20px", color: "#fff" }}>
          <div style={{ ...kpiLabel, color: "#8FA2C4" }}>No desean llamadas</div>
          <Skeleton className="w-20 bg-white/20" style={{ height: 28, marginTop: 12 }} />
          <div style={{ fontSize: 12, color: "#8FA2C4", marginTop: 8 }}>contactos marcados No Llamar</div>
        </div>
        <KpiSkeleton label="Clicks / llamada" icon={<Activity size={14} color={MUTED} />} sub="tasa de asistencia" />
      </div>

      {/* Combo por hora */}
      <div style={{ ...card, padding: "22px 24px 10px", marginBottom: 20, borderRadius: 18 }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div style={chartTitle}>Llamadas efectivas y clicks por hora</div>
            <div style={chartSub}>La asistencia (clicks) sigue el ritmo de las llamadas</div>
          </div>
          <div style={{ display: "flex", gap: 16, font: `600 12px ${FONT_MONO}` }}>
            <Legend color={RED} label="Llamadas" />
            <Legend color={GREEN} label="Clicks" />
          </div>
        </div>
        <Skeleton className="w-full rounded-lg" style={{ height: 314, margin: "8px 0" }} />
      </div>

      {/* Mapa + tabla por país */}
      <div style={{ display: "flex", gap: 20, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ flex: "1.6 1 460px", ...card, borderRadius: 18, padding: "22px 24px" }}>
          <div style={chartTitle}>Origen de las llamadas por país</div>
          <div style={chartSub}>Intensidad por volumen de llamadas</div>
          <Skeleton className="w-full mt-4 rounded-lg" style={{ height: 364 }} />
        </div>
        <div style={{ flex: "1 1 320px", ...card, borderRadius: 18, padding: "20px 22px" }}>
          <div style={{ ...cardTitle, marginBottom: 14 }}>Llamadas y tasa de contestación</div>
          <div style={{ display: "flex", justifyContent: "space-between", font: `600 9px/1 ${FONT_MONO}`, letterSpacing: ".1em", textTransform: "uppercase", color: "#A0AEC2", marginBottom: 10 }}>
            <span>País · llamadas</span>
            <span>Tasa contest.</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 17 }}>
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3.5 w-16" />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                  <Skeleton className="flex-1" style={{ height: 7, borderRadius: 4 }} />
                  <Skeleton className="h-3" style={{ width: 46 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Asistencia + tasa + top horas */}
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <div style={{ flex: "1.2 1 320px", background: "linear-gradient(135deg,#EFF4FF,#F6F0FF)", border: "1px solid #DCE3EC", borderRadius: 18, padding: 24 }}>
          <div style={{ ...kpiLabel, color: "#7C4DFF" }}>Asistencia del período</div>
          <Skeleton className="w-4/5 bg-slate-300/60" style={{ height: 22, marginTop: 16 }} />
          <Skeleton className="w-1/2 bg-slate-300/60" style={{ height: 22, marginTop: 8 }} />
          <Skeleton className="h-3.5 w-3/4 bg-slate-300/60" style={{ marginTop: 14 }} />
        </div>
        <div style={{ flex: "1 1 240px", ...card, borderRadius: 18, padding: "20px 22px" }}>
          <div style={cardTitle}>Tasa de asistencia</div>
          <div style={{ fontSize: 12, color: MUTED }}>clicks por cada llamada efectiva</div>
          <Skeleton className="w-full rounded-lg" style={{ height: 180 }} />
        </div>
        <div style={{ flex: "1 1 240px", ...card, borderRadius: 18, padding: "20px 22px" }}>
          <div style={{ ...cardTitle, marginBottom: 14 }}>Top horas</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 17 }}>
                  <Skeleton className="h-3.5 w-12" />
                  <Skeleton className="h-3.5 w-10" />
                </div>
                <Skeleton className="w-full" style={{ height: 7, borderRadius: 4, marginTop: 5 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Lanzamiento v2: igual que pages/LanzamientoV2.tsx mientras carga las métricas del día. */
export function LanzamientoV2SectionSkeleton() {
  return (
    <div style={{ background: "#EEF1F6", minHeight: "100%", fontFamily: FONT_SANS, color: NAVY }} aria-busy="true" aria-label="Cargando">
      <div style={{ padding: "32px 32px 60px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 22, letterSpacing: "-.01em" }}>Lanzamiento v2</div>
            <div style={{ fontSize: 13, color: MUTED, marginTop: 3 }}>Actividad por hora del día y relación con la asistencia</div>
          </div>
          {/* Hoy, Personalizado y refrescar */}
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Skeleton style={{ width: 54, height: 38, borderRadius: 10 }} />
            <Skeleton style={{ width: 145, height: 38, borderRadius: 10 }} />
            <Skeleton style={{ width: 38, height: 38, borderRadius: 10 }} />
          </div>
        </div>
        <LanzamientoV2BoardSkeleton />
      </div>
    </div>
  )
}
