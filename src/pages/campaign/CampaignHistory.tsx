import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle, Bot, CalendarDays, ChevronLeft, ChevronRight, CircleDot, Loader2, Pause, Play,
  RefreshCw, RotateCcw, Search, Trash2, X, XCircle,
} from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Skeleton } from '../../components/ui/skeleton';
import { deleteBatchCall, fetchBatchCalls } from '../../api';
import {
  CallshiftCampaign, deleteCallshiftCampaign, fetchCallshiftCampaigns, setCallshiftCampaignActive,
} from '../../services/api/callshift';
import {
  BatchCampaign, BatchWorkspace, cancelBatchCampaign, fetchBatchCampaigns, pauseBatchCampaign,
  resumeBatchCampaign, retryFailedBatchCampaign,
} from '../../services/api/batchCampaigns';
import type { UseCreditsResult } from '../../hooks/useCredits';
import { CAMPAIGN_PAGE_SIZE } from '../../lib/constants';
import { ALL, FilterSelect } from './FilterSelect';
import { BatchCampaignDetailModal } from './BatchCampaignDetailModal';
import { RetellBatchDetailModal } from './RetellBatchDetailModal';
import { CallshiftCampaignDetailModal } from './CallshiftCampaignDetailModal';
import {
  DATE_PRESETS, DatePreset, PROVIDER_BADGE, PROVIDER_LABEL, RetellBatchWithWorkspace, STATUS_META,
  STATUS_ORDER, UnifiedRow, UnifiedStatus, dateRange, formatDateTime, fromCallshift, fromRetellBatch,
  fromScheduled, providerOf, sortRows,
} from './unifiedCampaigns';

// Historial único de campañas: CallShift, campañas programadas y lotes de Retell en
// una sola lista, con los mismos filtros. Cada campaña conserva las acciones que
// tenía en su lista original (pausar, reanudar, reintentar, cancelar, borrar).

/** Tarjetas de campaña de mentira mientras carga la lista (misma forma que las reales). */
export function CampaignCardsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="grid gap-3" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Skeleton className={`h-4 ${i % 2 ? 'w-40' : 'w-56'}`} />
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="h-3 w-64 max-w-full" />
            </div>
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-7 w-20 rounded-lg" />
              <Skeleton className="h-7 w-16 rounded-lg" />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-2 flex-1 min-w-[140px] rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

const REFRESH_MS = 30_000;
const NO_CREDITS_HINT = 'Sin créditos: contactá a soporte para recargar.';

const dateInputCls =
  'h-7 rounded-md border-0 bg-transparent px-1 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500';
const actionBtn =
  'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors disabled:opacity-50 disabled:cursor-not-allowed';

type SourceState<T> = { data: T[]; loading: boolean; error: string | null };
const initialSource = <T,>(enabled: boolean): SourceState<T> => ({ data: [], loading: enabled, error: null });

export function CampaignHistory({
  clientId,
  sources,
  workspaceNameByIndex,
  batchWorkspaces,
  workspacesLoading,
  credits,
  reloadNonce,
  headerActions,
}: {
  clientId: string;
  sources: { callshift: boolean; scheduled: boolean; retell: boolean };
  workspaceNameByIndex: Record<number, string>;
  batchWorkspaces: BatchWorkspace[];
  /** Mientras cargan los workspaces de programadas, su lista sigue "cargando". */
  workspacesLoading?: boolean;
  credits?: UseCreditsResult;
  /** Cambia después de lanzar una campaña: recarga todo. */
  reloadNonce: number;
  headerActions?: ReactNode;
}) {
  const noCredits = credits?.blocked === true;
  const pausedFor = useCallback(
    (provider: 'callshift' | 'batch') =>
      new Set((credits?.credits?.paused_campaigns ?? []).filter((p) => p.provider === provider).map((p) => p.campaign_id)),
    [credits?.credits],
  );

  const [callshift, setCallshift] = useState<SourceState<CallshiftCampaign>>(() => initialSource(sources.callshift));
  const [scheduled, setScheduled] = useState<SourceState<BatchCampaign>>(() => initialSource(sources.scheduled));
  const [retell, setRetell] = useState<SourceState<RetellBatchWithWorkspace>>(() => initialSource(sources.retell));

  const [search, setSearch] = useState('');
  const [agentFilter, setAgentFilter] = useState<string>(ALL);
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [datePreset, setDatePreset] = useState<DatePreset>(ALL);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<UnifiedRow | null>(null);
  const [detail, setDetail] = useState<UnifiedRow | null>(null);

  // ── Carga ────────────────────────────────────────────────────────────────
  const loadCallshift = useCallback(async () => {
    if (!sources.callshift) return;
    try {
      const data = await fetchCallshiftCampaigns(clientId);
      setCallshift({ data, loading: false, error: null });
    } catch (err) {
      setCallshift((p) => ({ ...p, loading: false, error: err instanceof Error ? err.message : 'Error al cargar' }));
    }
  }, [clientId, sources.callshift]);

  // Una consulta por workspace (el backend pagina por workspace).
  const workspaceIds = batchWorkspaces.map((w) => w.id).join(',');
  const loadScheduled = useCallback(async () => {
    if (!sources.scheduled || workspacesLoading) return;
    const ids = workspaceIds ? workspaceIds.split(',') : [];
    try {
      const lists = await Promise.all(ids.map((id) => fetchBatchCampaigns(clientId, { workspaceId: id })));
      setScheduled({ data: lists.flat(), loading: false, error: null });
    } catch (err) {
      setScheduled((p) => ({ ...p, loading: false, error: err instanceof Error ? err.message : 'Error al cargar' }));
    }
  }, [clientId, sources.scheduled, workspaceIds, workspacesLoading]);

  const loadRetell = useCallback(async () => {
    if (!sources.retell) return;
    try {
      const list = await fetchBatchCalls(clientId); // todos los workspaces
      setRetell({
        data: (list || []).map((b) => ({ ...b, workspace_index: b.workspace_index ?? 0 })),
        loading: false,
        error: null,
      });
    } catch (err) {
      setRetell((p) => ({ ...p, loading: false, error: err instanceof Error ? err.message : 'Error al cargar' }));
    }
  }, [clientId, sources.retell]);

  const reloadAll = useCallback(() => {
    if (sources.callshift) setCallshift((p) => ({ ...p, loading: true }));
    if (sources.scheduled) setScheduled((p) => ({ ...p, loading: true }));
    if (sources.retell) setRetell((p) => ({ ...p, loading: true }));
    void loadCallshift();
    void loadScheduled();
    void loadRetell();
  }, [sources.callshift, sources.scheduled, sources.retell, loadCallshift, loadScheduled, loadRetell]);

  useEffect(() => { void loadCallshift(); }, [loadCallshift, reloadNonce]);
  useEffect(() => { void loadScheduled(); }, [loadScheduled, reloadNonce]);
  useEffect(() => { void loadRetell(); }, [loadRetell, reloadNonce]);

  // CallShift y programadas cambian solas (cola, reintentos): se refrescan en segundo
  // plano. Los lotes de Retell se piden a Retell por workspace: solo al entrar,
  // con "Actualizar" o después de una acción.
  useEffect(() => {
    const id = window.setInterval(() => { void loadCallshift(); void loadScheduled(); }, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [loadCallshift, loadScheduled]);

  // ── Filas normalizadas ───────────────────────────────────────────────────
  const rows = useMemo(() => {
    const csPaused = pausedFor('callshift');
    const batchPaused = pausedFor('batch');
    const wsById = new Map(batchWorkspaces.map((w) => [w.id, w]));
    const out: UnifiedRow[] = [
      ...callshift.data.map((c) => fromCallshift(c, csPaused)),
      ...scheduled.data.map((c) => {
        const ws = wsById.get(c.workspace_id);
        const agentName = c.override_agent_id
          ? ws?.agents?.find((a) => a.retell_agent_id === c.override_agent_id)?.name ?? null
          : ws?.active_agent?.name ?? null;
        return fromScheduled(c, ws?.name ?? null, agentName, batchPaused);
      }),
      ...retell.data.map((b) => fromRetellBatch(b, workspaceNameByIndex[b.workspace_index] || `Workspace ${b.workspace_index + 1}`)),
    ];
    return sortRows(out);
  }, [callshift.data, scheduled.data, retell.data, batchWorkspaces, workspaceNameByIndex, pausedFor]);

  const agentOptions = useMemo(() => {
    const byId = new Map<string, string>();
    rows.forEach((r) => { if (r.agentId && !byId.has(r.agentId)) byId.set(r.agentId, r.agentName || r.agentId); });
    return [...byId].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [rows]);

  const range = useMemo(() => dateRange(datePreset, dateFrom, dateTo), [datePreset, dateFrom, dateTo]);

  // Todos los filtros menos el de estado: sobre esto se cuentan las opciones de estado.
  const filteredExceptStatus = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (agentFilter !== ALL && r.agentId !== agentFilter) return false;
      if (term) {
        const hay = [r.name, r.agentName, r.phone, r.workspace, r.key].some((v) => (v || '').toLowerCase().includes(term));
        if (!hay) return false;
      }
      if (range) {
        if (!r.date) return false;
        if (range.start && r.date < range.start.getTime()) return false;
        if (range.end && r.date >= range.end.getTime()) return false;
      }
      return true;
    });
  }, [rows, search, agentFilter, range]);

  const statusCounts = useMemo(() => {
    const counts = new Map<UnifiedStatus, number>();
    filteredExceptStatus.forEach((r) => counts.set(r.status, (counts.get(r.status) ?? 0) + 1));
    return counts;
  }, [filteredExceptStatus]);

  const visible = useMemo(
    () => (statusFilter !== ALL ? filteredExceptStatus.filter((r) => r.status === statusFilter) : filteredExceptStatus),
    [filteredExceptStatus, statusFilter],
  );

  useEffect(() => { setPage(1); }, [search, agentFilter, statusFilter, datePreset, dateFrom, dateTo]);
  const totalPages = Math.max(1, Math.ceil(visible.length / CAMPAIGN_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = visible.slice((safePage - 1) * CAMPAIGN_PAGE_SIZE, safePage * CAMPAIGN_PAGE_SIZE);

  const hasFilters = Boolean(
    search.trim() || agentFilter !== ALL || statusFilter !== ALL || datePreset !== ALL,
  );
  const clearFilters = () => {
    setSearch('');
    setAgentFilter(ALL);
    setStatusFilter(ALL);
    setDatePreset(ALL);
    setDateFrom('');
    setDateTo('');
  };

  const loading = callshift.loading || scheduled.loading || retell.loading;
  const sourceErrors = [
    callshift.error && `campañas de ${PROVIDER_LABEL.callshift}: ${callshift.error}`,
    scheduled.error && `campañas programadas: ${scheduled.error}`,
    retell.error && `lotes de ${PROVIDER_LABEL.retell}: ${retell.error}`,
  ].filter(Boolean) as string[];

  // ── Acciones ─────────────────────────────────────────────────────────────
  const run = async (key: string, fn: () => Promise<unknown>, after: () => Promise<void>) => {
    setBusy(key);
    setActionError(null);
    try {
      await fn();
      await after();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'La acción falló');
    } finally {
      setBusy(null);
    }
  };

  const toggleCallshift = (c: CallshiftCampaign) =>
    run(`callshift:${c.campaign_id}`, async () => {
      const res = await setCallshiftCampaignActive(clientId, c.campaign_id, !c.active);
      if (res.webhook?.warning) setNotice(res.webhook.warning);
      if (!c.active) void credits?.refresh();
    }, loadCallshift);

  const scheduledAction = (c: BatchCampaign, action: 'pause' | 'resume' | 'cancel' | 'retry') => {
    if (action === 'cancel' && !window.confirm(`¿Cancelar la campaña "${c.name}"? Las llamadas pendientes no se realizarán.`)) return;
    return run(`scheduled:${c.id}:${action}`, async () => {
      if (action === 'pause') await pauseBatchCampaign(clientId, c.id);
      if (action === 'resume') await resumeBatchCampaign(clientId, c.id);
      if (action === 'cancel') await cancelBatchCampaign(clientId, c.id);
      if (action === 'retry') await retryFailedBatchCampaign(clientId, c.id);
      if (action === 'resume' || action === 'retry') void credits?.refresh();
    }, loadScheduled);
  };

  const confirmDelete = async () => {
    const row = toDelete;
    if (!row) return;
    if (row.source === 'callshift') {
      await run(row.key, async () => {
        const res = await deleteCallshiftCampaign(clientId, row.raw.campaign_id);
        setNotice(res.warnings.length ? `Campaña borrada. ${res.warnings.join(' ')}` : 'Campaña borrada.');
      }, loadCallshift);
    } else if (row.source === 'retell') {
      await run(row.key, () => deleteBatchCall(clientId, row.raw.batch_call_id, row.raw.workspace_index), loadRetell);
    }
    setToDelete(null);
  };

  // ── Render ───────────────────────────────────────────────────────────────
  const renderActions = (r: UnifiedRow) => {
    if (r.source === 'callshift') {
      const c = r.raw;
      const isBusy = busy === r.key;
      // Una finalizada sigue 'active' en CallShift, pero no tiene nada que pausar: solo se puede borrar.
      const canToggle = c.status !== 'completed';
      const toggleBlocked = noCredits && !c.active;
      return (
        <>
          {canToggle && (
            <span title={toggleBlocked ? NO_CREDITS_HINT : undefined}>
              <Button type="button" size="sm" variant="outline" onClick={() => toggleCallshift(c)} disabled={toggleBlocked || isBusy}>
                {isBusy ? <Loader2 className="w-4 h-4 animate-spin" />
                  : c.active ? <><Pause className="w-4 h-4 mr-1" />Pausar</>
                  : <><Play className="w-4 h-4 mr-1" />{c.status === 'paused' ? 'Reanudar' : 'Lanzar ahora'}</>}
              </Button>
            </span>
          )}
          <Button type="button" size="sm" variant="outline" onClick={() => setToDelete(r)} disabled={isBusy} title="Borrar">
            <Trash2 className="w-4 h-4" />
          </Button>
        </>
      );
    }
    if (r.source === 'scheduled') {
      const c = r.raw;
      const b = (a: string) => busy === `scheduled:${c.id}:${a}`;
      return (
        <>
          {c.status === 'ongoing' && (
            <button type="button" onClick={() => scheduledAction(c, 'pause')} disabled={b('pause')} className={`${actionBtn} border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100`}>
              <Pause className="w-3.5 h-3.5" /> Pausar
            </button>
          )}
          {c.status === 'paused' && (
            <button type="button" onClick={() => scheduledAction(c, 'resume')} disabled={noCredits || b('resume')} title={noCredits ? NO_CREDITS_HINT : undefined} className={`${actionBtn} border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100`}>
              <Play className="w-3.5 h-3.5" /> Reanudar
            </button>
          )}
          {c.status === 'sent' && c.failed > 0 && (
            <button type="button" onClick={() => scheduledAction(c, 'retry')} disabled={noCredits || b('retry')} title={noCredits ? NO_CREDITS_HINT : 'Reintentar fallidas'} className={`${actionBtn} border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100`}>
              <RotateCcw className="w-3.5 h-3.5" /> Reintentar
            </button>
          )}
          {['planned', 'ongoing', 'paused'].includes(c.status) && (
            <button type="button" onClick={() => scheduledAction(c, 'cancel')} disabled={b('cancel')} className={`${actionBtn} border-red-200 bg-red-50 text-red-700 hover:bg-red-100`}>
              <XCircle className="w-3.5 h-3.5" /> Cancelar
            </button>
          )}
        </>
      );
    }
    // Lote de Retell: solo se puede eliminar (como en la lista anterior).
    if (!(r.raw.status || '').trim()) return null;
    return (
      <Button type="button" size="sm" variant="outline" onClick={() => setToDelete(r)} disabled={busy === r.key} title="Eliminar">
        <Trash2 className="w-4 h-4" />
      </Button>
    );
  };

  const subtitle = (r: UnifiedRow) => {
    const parts: ReactNode[] = [];
    if (r.agentName) parts.push(r.agentName);
    if (r.phone) parts.push(r.phone);
    if (r.workspace) parts.push(r.workspace);
    if (r.date && r.dateLabel) parts.push(`${r.dateLabel} ${formatDateTime(r.date)}`);
    if (r.source === 'callshift' && r.raw.status === 'in_progress' && r.raw.queued) parts.push(`quedan ${r.raw.queued} en cola`);
    if (r.source === 'scheduled' && r.raw.call_window) parts.push('ventana horaria');
    return parts.map((p, i) => <span key={i}>{i > 0 && ' · '}{p}</span>);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-slate-200">
      <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-blue-50">
        <h3 className="text-lg font-semibold text-slate-800">Campañas</h3>
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar campaña, agente o número"
              className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64 min-w-0"
            />
          </div>
          <Button type="button" variant="outline" onClick={reloadAll} disabled={loading} title="Actualizar">
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          {headerActions}
        </div>
      </div>

      <div className="px-6 py-3 border-b border-slate-200 flex flex-wrap items-center gap-2 bg-white">
        <FilterSelect
          ariaLabel="Filtrar por agente"
          icon={<Bot className="h-4 w-4" />}
          value={agentFilter}
          onChange={setAgentFilter}
          options={[{ value: ALL, label: 'Todos los agentes' }, ...agentOptions.map((a) => ({ value: a.id, label: a.name }))]}
        />
        <FilterSelect
          ariaLabel="Filtrar por estado"
          icon={<CircleDot className="h-4 w-4" />}
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: ALL, label: 'Todos los estados', hint: filteredExceptStatus.length },
            ...STATUS_ORDER.filter((s) => statusCounts.has(s) || s === statusFilter).map((s) => ({
              value: s,
              label: STATUS_META[s].label,
              dot: STATUS_META[s].dot,
              hint: statusCounts.get(s) ?? 0,
            })),
          ]}
        />
        <FilterSelect
          ariaLabel="Filtrar por fecha"
          icon={<CalendarDays className="h-4 w-4" />}
          value={datePreset}
          onChange={(v) => setDatePreset(v as DatePreset)}
          options={DATE_PRESETS}
        />
        {datePreset === 'custom' && (
          <div className="inline-flex h-9 items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2 text-sm text-blue-700 shadow-sm">
            <span className="px-1 text-xs font-medium">Desde</span>
            <input type="date" className={dateInputCls} value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} aria-label="Desde" />
            <span className="px-1 text-xs font-medium">hasta</span>
            <input type="date" className={dateInputCls} value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} aria-label="Hasta" />
          </div>
        )}
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-4 w-4" />Limpiar
          </button>
        )}
        <span className="ml-auto text-xs text-slate-500">
          {loading && rows.length === 0 ? <Skeleton className="inline-block h-3 w-20 align-middle" />
            : visible.length === rows.length ? `${rows.length} campañas` : `${visible.length} de ${rows.length} campañas`}
        </span>
      </div>

      {(sourceErrors.length > 0 || actionError) && (
        <div className="m-6 mb-0 space-y-1 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {actionError && <p className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{actionError}</p>}
          {sourceErrors.map((e) => (
            <p key={e} className="flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />No se pudieron cargar las {e}</p>
          ))}
        </div>
      )}
      {notice && (
        <div className="m-6 mb-0 flex items-center justify-between rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          {notice}
          <button type="button" onClick={() => setNotice(null)}>✕</button>
        </div>
      )}

      <div className="p-6">
        {loading && rows.length === 0 ? (
          <CampaignCardsSkeleton />
        ) : visible.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            {rows.length === 0 ? 'Todavía no hay campañas.' : 'Ninguna campaña coincide con los filtros.'}
          </div>
        ) : (
          <div className="grid gap-3">
            {pageRows.map((r) => {
              const st = STATUS_META[r.status];
              const provider = providerOf(r.source);
              const pct = r.total && r.done !== null ? Math.min(100, Math.round((r.done / r.total) * 100)) : null;
              return (
                <div
                  key={r.key}
                  onClick={() => setDetail(r)}
                  title="Ver detalle"
                  className="rounded-xl border border-slate-200 p-4 transition-shadow hover:shadow-md cursor-pointer"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900 truncate max-w-full">{r.name}</p>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${PROVIDER_BADGE[provider]}`}>
                          {PROVIDER_LABEL[provider]}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${st.cls}`}>
                          {r.statusLabel ?? st.label}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{subtitle(r)}</p>
                      {r.source === 'callshift' && r.raw.status === 'schedule_failed' && r.raw.schedule_error && (
                        <p className="text-xs text-red-600 mt-1">{r.raw.schedule_error}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      {renderActions(r)}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
                    <span>Contactos <strong className="text-slate-800">{r.total?.toLocaleString() ?? '—'}</strong></span>
                    <span>Llamadas hechas <strong className="text-slate-800">{r.done?.toLocaleString() ?? '—'}</strong></span>
                    <span>Contestadas <strong className="text-emerald-700">{r.answered?.toLocaleString() ?? '—'}</strong></span>
                    {r.source === 'scheduled' && r.raw.failed > 0 && (
                      <span>Fallidas <strong className="text-red-600">{r.raw.failed.toLocaleString()}</strong></span>
                    )}
                    {pct !== null && (
                      <span className="flex flex-1 min-w-[140px] items-center gap-2">
                        <span className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
                          <span className="block h-full bg-blue-500" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="w-9 text-right text-slate-500">{pct}%</span>
                      </span>
                    )}
                  </div>
                  {r.source === 'callshift' && !!r.raw.skipped_total && (
                    <p className="text-xs text-slate-400 mt-2">{r.raw.skipped_total} contactos descartados al cargar.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 pt-5 mt-5 border-t border-slate-100 text-sm text-slate-600">
            <button type="button" onClick={() => setPage(Math.max(1, safePage - 1))} disabled={safePage <= 1} className="p-2 rounded-lg border border-slate-300 hover:bg-slate-50 disabled:opacity-40">
              <ChevronLeft className="w-4 h-4" />
            </button>
            Página {safePage} de {totalPages}
            <button type="button" onClick={() => setPage(Math.min(totalPages, safePage + 1))} disabled={safePage >= totalPages} className="p-2 rounded-lg border border-slate-300 hover:bg-slate-50 disabled:opacity-40">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {detail?.source === 'scheduled' && (
        <BatchCampaignDetailModal
          clientId={clientId}
          campaign={detail.raw}
          statusLabel={detail.statusLabel ?? STATUS_META[detail.status].label}
          workspace={batchWorkspaces.find((w) => w.id === detail.raw.workspace_id) ?? null}
          onClose={() => setDetail(null)}
        />
      )}
      {detail?.source === 'callshift' && (
        <CallshiftCampaignDetailModal
          clientId={clientId}
          campaign={detail.raw}
          status={detail.status}
          statusLabel={detail.statusLabel}
          onClose={() => setDetail(null)}
        />
      )}
      {detail?.source === 'retell' && (
        <RetellBatchDetailModal
          clientId={clientId}
          batch={detail.raw}
          status={detail.status}
          workspaceName={detail.workspace}
          onClose={() => setDetail(null)}
        />
      )}

      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setToDelete(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-800 mb-2">¿Borrar campaña?</h3>
            <p className="text-slate-600 text-sm mb-4">
              {toDelete.source === 'callshift'
                ? <>Se pausa &quot;{toDelete.name}&quot;, se cancelan las llamadas que quedan pendientes y se borra. Las llamadas ya hechas siguen en el historial.</>
                : <>Se eliminará la campaña &quot;{toDelete.name}&quot;. Esta acción no se puede deshacer.</>}
            </p>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setToDelete(null)}>Cancelar</Button>
              <Button type="button" variant="destructive" onClick={confirmDelete} disabled={busy === toDelete.key}>
                {busy === toDelete.key ? 'Borrando...' : 'Borrar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
