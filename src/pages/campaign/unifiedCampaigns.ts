// Modelo común del historial unificado de campañas. Junta tres orígenes que hasta
// ahora tenían cada uno su lista:
//   - callshift: campañas de CallShift
//   - scheduled: "campañas programadas" (servicio propio de lotes sobre Retell)
//   - retell:    lotes nativos de Retell (batch-call)
// Vive aparte de los componentes para no romper el Fast Refresh.
import type { RetellBatchCall } from '../../types';
import type { CallshiftCampaign } from '../../services/api/callshift';
import type { BatchCampaign } from '../../services/api/batchCampaigns';
import { ALL } from './FilterSelect';

export type CampaignSource = 'callshift' | 'scheduled' | 'retell';
export type Provider = 'callshift' | 'retell';

// Decisión del 10/12/2026: en el selector y en el historial unificados se muestra
// el proveedor de cada agente/campaña.
export const PROVIDER_LABEL: Record<Provider, string> = { callshift: 'CallShift', retell: 'Retell' };
export const PROVIDER_BADGE: Record<Provider, string> = {
  callshift: 'bg-violet-100 text-violet-700',
  retell: 'bg-sky-100 text-sky-700',
};
export const providerOf = (source: CampaignSource): Provider => (source === 'callshift' ? 'callshift' : 'retell');

export type UnifiedStatus = 'in_progress' | 'scheduled' | 'paused' | 'failed' | 'draft' | 'completed' | 'cancelled';

export const STATUS_META: Record<UnifiedStatus, { label: string; cls: string; dot: string }> = {
  in_progress: { label: 'En curso', cls: 'bg-blue-100 text-blue-800', dot: 'bg-blue-500' },
  scheduled: { label: 'Programada', cls: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  paused: { label: 'Pausada', cls: 'bg-orange-100 text-orange-700', dot: 'bg-orange-400' },
  failed: { label: 'No se pudo lanzar', cls: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
  draft: { label: 'Sin lanzar', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-300' },
  completed: { label: 'Finalizada', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  cancelled: { label: 'Cancelada', cls: 'bg-slate-200 text-slate-600', dot: 'bg-slate-400' },
};

// Orden del filtro y de la lista: lo más accionable primero.
export const STATUS_ORDER: UnifiedStatus[] = ['in_progress', 'scheduled', 'paused', 'failed', 'draft', 'completed', 'cancelled'];

export interface RetellBatchWithWorkspace extends RetellBatchCall {
  workspace_index: number;
}

interface RowBase {
  key: string;
  name: string;
  status: UnifiedStatus;
  /** Reemplaza la etiqueta del estado (p. ej. "Pausada · sin créditos"). */
  statusLabel?: string;
  agentId: string | null;
  agentName: string | null;
  phone: string | null;
  workspace: string | null;
  /** Fecha para ordenar y filtrar (epoch ms): lanzamiento, programación o creación. */
  date: number | null;
  dateLabel: 'lanzada' | 'programada' | 'creada' | null;
  total: number | null;
  done: number | null;
  answered: number | null;
}

export type UnifiedRow =
  | (RowBase & { source: 'callshift'; raw: CallshiftCampaign })
  | (RowBase & { source: 'scheduled'; raw: BatchCampaign })
  | (RowBase & { source: 'retell'; raw: RetellBatchWithWorkspace });

const ms = (v: string | number | null | undefined): number | null => {
  if (v === null || v === undefined || v === '') return null;
  const t = typeof v === 'number' ? v : new Date(v).getTime();
  return Number.isFinite(t) && t > 0 ? t : null;
};

export function fromCallshift(c: CallshiftCampaign, pausedForCredits: Set<string>): UnifiedRow {
  const launched = ms(c.launched_at);
  const scheduled = c.status === 'scheduled' ? ms(c.scheduled_at) : null;
  const created = ms(c.created_at);
  return {
    source: 'callshift',
    raw: c,
    key: `callshift:${c.campaign_id}`,
    name: c.name || c.campaign_id,
    status: c.status === 'schedule_failed' ? 'failed' : c.status,
    statusLabel: c.status === 'paused' && pausedForCredits.has(c.campaign_id) ? 'Pausada · sin créditos' : undefined,
    agentId: c.agent_id,
    agentName: c.agent_name || c.agent_id,
    phone: c.phone_number,
    workspace: null,
    date: launched ?? scheduled ?? created,
    dateLabel: launched ? 'lanzada' : scheduled ? 'programada' : created ? 'creada' : null,
    total: c.metrics?.totalCalls ?? c.contacts_total ?? null,
    done: c.metrics?.callsCompleted ?? null,
    answered: c.metrics?.reached ?? null,
  };
}

const SCHEDULED_STATUS: Record<BatchCampaign['status'], UnifiedStatus> = {
  draft: 'draft',
  planned: 'scheduled',
  ongoing: 'in_progress',
  paused: 'paused',
  sent: 'completed',
  cancelled: 'cancelled',
};

export function fromScheduled(
  c: BatchCampaign,
  workspaceName: string | null,
  agentName: string | null,
  pausedForCredits: Set<string>,
): UnifiedRow {
  const t = c.tasks_by_status ?? {};
  const closed = (t.completed ?? 0) + (t.failed ?? 0) + (t.cancelled ?? 0);
  const scheduled = c.status === 'planned' ? ms(c.scheduled_at) : null;
  return {
    source: 'scheduled',
    raw: c,
    key: `scheduled:${c.id}`,
    name: c.name || c.id,
    status: SCHEDULED_STATUS[c.status] ?? 'in_progress',
    statusLabel: c.status === 'paused' && pausedForCredits.has(c.id) ? 'Pausada · sin créditos' : undefined,
    agentId: c.override_agent_id,
    agentName: agentName ?? null,
    phone: c.from_number || null,
    workspace: workspaceName,
    date: scheduled ?? ms(c.scheduled_at) ?? ms(c.created_at),
    dateLabel: scheduled ? 'programada' : 'creada',
    total: c.total_tasks ?? null,
    done: c.tasks_by_status ? closed : c.sent ?? null,
    answered: c.picked_up ?? null,
  };
}

function retellStatus(raw: string | null | undefined): UnifiedStatus {
  switch ((raw || '').toLowerCase().trim()) {
    case 'planned':
    case 'scheduled':
    case 'pending':
      return 'scheduled';
    case 'draft':
      return 'draft';
    case 'paused':
      return 'paused';
    case 'sent':
    case 'completed':
      return 'completed';
    // 'stopped': el lote se detuvo y no sigue (Retell no lo reanuda). Antes caía en "En curso".
    case 'stopped':
    case 'cancelled':
    case 'canceled':
      return 'cancelled';
    case 'failed':
    case 'error':
      return 'failed';
    default:
      return 'in_progress';
  }
}

export function fromRetellBatch(b: RetellBatchWithWorkspace, workspaceName: string | null): UnifiedRow {
  const status = retellStatus(b.status);
  const scheduled = ms(b.scheduled_timestamp);
  return {
    source: 'retell',
    raw: b,
    key: `retell:${b.workspace_index}:${b.batch_call_id}`,
    name: b.name || b.batch_call_id,
    status,
    agentId: null, // la lista de Retell no trae el agente: se pide al abrir el detalle
    agentName: null,
    phone: b.from_number || null,
    workspace: workspaceName,
    date: scheduled ?? ms(b.last_sent_timestamp),
    dateLabel: status === 'scheduled' ? 'programada' : scheduled ? 'lanzada' : null,
    total: b.total_task_count ?? b.total ?? null,
    done: b.sent ?? null,
    answered: b.picked_up ?? null,
  };
}

export function sortRows(rows: UnifiedRow[]): UnifiedRow[] {
  const prio = (s: UnifiedStatus) => STATUS_ORDER.indexOf(s);
  // Activas primero (en curso, programadas, pausadas...); dentro de cada grupo, las más recientes.
  const active = (s: UnifiedStatus) => (s === 'completed' || s === 'cancelled' ? 1 : 0);
  return [...rows].sort(
    (a, b) =>
      active(a.status) - active(b.status) ||
      (active(a.status) === 0 ? prio(a.status) - prio(b.status) : 0) ||
      (b.date ?? 0) - (a.date ?? 0),
  );
}

// ── Filtro de fecha (mismo criterio que tenía la lista de CallShift) ─────────

export type DatePreset = typeof ALL | 'today' | '7d' | '30d' | 'custom';
export const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: ALL, label: 'Cualquier fecha' },
  { value: 'today', label: 'Hoy' },
  { value: '7d', label: 'Últimos 7 días' },
  { value: '30d', label: 'Últimos 30 días' },
  { value: 'custom', label: 'Rango personalizado' },
];

const startOfLocalDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
// 'YYYY-MM-DD' de un <input type="date"> → medianoche local de ese día.
const parseLocalDay = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};

// Rango [desde, hasta) en hora del navegador, la misma en la que se muestran las fechas.
export function dateRange(preset: DatePreset, from: string, to: string): { start: Date | null; end: Date | null } | null {
  const today = startOfLocalDay(new Date());
  const daysAgo = (n: number) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - n);
  switch (preset) {
    case 'today': return { start: today, end: null };
    case '7d': return { start: daysAgo(6), end: null };
    case '30d': return { start: daysAgo(29), end: null };
    case 'custom': {
      const start = from ? parseLocalDay(from) : null;
      const toDay = to ? parseLocalDay(to) : null;
      const end = toDay ? new Date(toDay.getFullYear(), toDay.getMonth(), toDay.getDate() + 1) : null;
      return start || end ? { start, end } : null;
    }
    default: return null;
  }
}

export const formatDateTime = (t: number | null) =>
  t ? new Date(t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—';

// ── Selector de agente para "Nueva campaña" ─────────────────────────────────

/** Cómo se lanza una campaña con un agente de Retell para este cliente. */
export type RetellRoute = 'scheduled' | 'native';

export type AgentChoice =
  | { provider: 'callshift'; agentId: string; agentName: string }
  | { provider: 'retell'; route: 'scheduled'; workspaceId: string; agentId: string; agentName: string }
  | { provider: 'retell'; route: 'native'; workspaceIndex: number; agentId: string; agentName: string };
