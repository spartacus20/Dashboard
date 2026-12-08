import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Bot, CalendarDays, CircleDot, Loader2, Pause, Play, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import { Button } from '../../components/ui/button';
import {
  CallshiftAgent,
  CallshiftCampaign,
  CallshiftCampaignStatus,
  CallshiftPhone,
  deleteCallshiftCampaign,
  fetchCallshiftAgents,
  fetchCallshiftCampaigns,
  fetchCallshiftPhones,
  setCallshiftCampaignActive,
} from '../../services/api/callshift';
import { CallshiftNewCampaignModal } from './CallshiftNewCampaignModal';
import { ALL, FilterSelect } from './FilterSelect';
import type { UseCreditsResult } from '../../hooks/useCredits';

// Campañas de CallShift del cliente: listado con métricas, pausar/reanudar, borrar y
// crear nuevas. Solo aparecen las campañas de los agentes asignados al cliente.

const REFRESH_MS = 30_000;

const STATUS: Record<CallshiftCampaignStatus, { label: string; cls: string; dot: string }> = {
  in_progress: { label: 'En curso', cls: 'bg-blue-100 text-blue-800', dot: 'bg-blue-500' },
  scheduled: { label: 'Programada', cls: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  schedule_failed: { label: 'No se pudo lanzar', cls: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
  paused: { label: 'Pausada', cls: 'bg-slate-200 text-slate-700', dot: 'bg-slate-400' },
  draft: { label: 'Sin lanzar', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-300' },
  completed: { label: 'Finalizada', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
};

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : '—';

// Orden del filtro de estado (lo más accionable primero).
const STATUS_ORDER: CallshiftCampaignStatus[] = ['in_progress', 'scheduled', 'paused', 'completed', 'draft', 'schedule_failed'];

type DatePreset = typeof ALL | 'today' | '7d' | '30d' | 'custom';
const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: ALL, label: 'Cualquier fecha' },
  { value: 'today', label: 'Lanzadas hoy' },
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
function dateRange(preset: DatePreset, from: string, to: string): { start: Date | null; end: Date | null } | null {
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

const dateInputCls =
  'h-7 rounded-md border-0 bg-transparent px-1 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500';

const NO_CREDITS_HINT = 'Sin créditos: contactá a soporte para recargar.';

export function CallshiftCampaignsTab({ clientId, credits }: { clientId: string; credits?: UseCreditsResult }) {
  // Créditos prepago (solo algunos clientes): sin saldo no se puede crear, lanzar ni
  // reanudar (el backend responde 402). Las pausadas por saldo se marcan aparte.
  const noCredits = credits?.blocked === true;
  const pausedForCredits = useMemo(
    () => new Set(
      (credits?.credits?.paused_campaigns ?? []).filter((p) => p.provider === 'callshift').map((p) => p.campaign_id),
    ),
    [credits?.credits],
  );
  const [campaigns, setCampaigns] = useState<CallshiftCampaign[]>([]);
  const [agents, setAgents] = useState<CallshiftAgent[]>([]);
  const [phones, setPhones] = useState<CallshiftPhone[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [agentFilter, setAgentFilter] = useState<string>(ALL);
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [datePreset, setDatePreset] = useState<DatePreset>(ALL);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<CallshiftCampaign | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadCampaigns = useCallback(async () => {
    try {
      setCampaigns(await fetchCallshiftCampaigns(clientId));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar las campañas');
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    setLoading(true);
    loadCampaigns();
    Promise.all([fetchCallshiftAgents(clientId), fetchCallshiftPhones(clientId)])
      .then(([a, p]) => {
        setAgents(a);
        setPhones(p);
      })
      .catch(() => {});
    const id = window.setInterval(loadCampaigns, REFRESH_MS);
    return () => window.clearInterval(id);
  }, [clientId, loadCampaigns]);

  // Agentes del filtro: los asignados más los que aparezcan en campañas (por si cambió el nombre).
  const agentOptions = useMemo(() => {
    const byId = new Map<string, string>();
    agents.forEach((a) => byId.set(a.agent_id, a.name || a.agent_id));
    campaigns.forEach((c) => { if (c.agent_id && !byId.has(c.agent_id)) byId.set(c.agent_id, c.agent_name || c.agent_id); });
    return [...byId].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [agents, campaigns]);

  const range = useMemo(() => dateRange(datePreset, dateFrom, dateTo), [datePreset, dateFrom, dateTo]);

  // Todos los filtros menos el de estado: sobre esto se cuentan las opciones de estado.
  const filteredExceptStatus = useMemo(() => {
    const term = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (term && !(c.name || '').toLowerCase().includes(term) && !(c.agent_name || '').toLowerCase().includes(term)) return false;
      if (agentFilter !== ALL && c.agent_id !== agentFilter) return false;
      if (range) {
        if (!c.launched_at) return false; // sin lanzar no entra en un filtro de fecha
        const t = new Date(c.launched_at).getTime();
        if (range.start && t < range.start.getTime()) return false;
        if (range.end && t >= range.end.getTime()) return false;
      }
      return true;
    });
  }, [campaigns, search, agentFilter, range]);

  const statusCounts = useMemo(() => {
    const counts = new Map<CallshiftCampaignStatus, number>();
    filteredExceptStatus.forEach((c) => counts.set(c.status, (counts.get(c.status) ?? 0) + 1));
    return counts;
  }, [filteredExceptStatus]);

  const visible = useMemo(
    () => (statusFilter !== ALL ? filteredExceptStatus.filter((c) => c.status === statusFilter) : filteredExceptStatus),
    [filteredExceptStatus, statusFilter],
  );

  const hasFilters = Boolean(search.trim() || agentFilter !== ALL || statusFilter !== ALL || datePreset !== ALL);
  const clearFilters = () => {
    setSearch('');
    setAgentFilter(ALL);
    setStatusFilter(ALL);
    setDatePreset(ALL);
    setDateFrom('');
    setDateTo('');
  };

  const toggle = async (c: CallshiftCampaign) => {
    setBusy(c.campaign_id);
    setError(null);
    try {
      const res = await setCallshiftCampaignActive(clientId, c.campaign_id, !c.active);
      if (res.webhook?.warning) setNotice(res.webhook.warning);
      await loadCampaigns();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la campaña');
    } finally {
      setBusy(null);
      if (!c.active) void credits?.refresh();
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setBusy(toDelete.campaign_id);
    setError(null);
    try {
      const res = await deleteCallshiftCampaign(clientId, toDelete.campaign_id);
      setNotice(res.warnings.length ? `Campaña borrada. ${res.warnings.join(' ')}` : 'Campaña borrada.');
      setToDelete(null);
      await loadCampaigns();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo borrar la campaña');
    } finally {
      setBusy(null);
    }
  };

  const canCreate = agents.length > 0 && phones.length > 0;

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
              placeholder="Buscar campaña o agente"
              className="pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <Button type="button" variant="outline" onClick={() => { setLoading(true); loadCampaigns(); }} disabled={loading}>
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <span title={noCredits ? NO_CREDITS_HINT : undefined}>
            <Button
              type="button"
              onClick={() => setShowNew(true)}
              disabled={!canCreate || noCredits}
              title={canCreate ? '' : 'Tu cuenta todavía no tiene un agente con número asignado'}
            >
              <Plus className="w-4 h-4 mr-1" />
              Nueva campaña
            </Button>
          </span>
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
              label: STATUS[s].label,
              dot: STATUS[s].dot,
              hint: statusCounts.get(s) ?? 0,
            })),
          ]}
        />
        <FilterSelect
          ariaLabel="Filtrar por fecha de lanzamiento"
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
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />Limpiar
          </button>
        )}
        <span className="ml-auto text-xs text-slate-500">
          {visible.length === campaigns.length ? `${campaigns.length} campañas` : `${visible.length} de ${campaigns.length} campañas`}
        </span>
      </div>

      {error && (
        <div className="m-6 mb-0 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4" /> {error}
        </div>
      )}
      {notice && (
        <div className="m-6 mb-0 flex items-center justify-between rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
          {notice}
          <button type="button" onClick={() => setNotice(null)}>✕</button>
        </div>
      )}

      <div className="p-6">
        {loading && campaigns.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-slate-500 gap-2">
            <Loader2 className="w-5 h-5 animate-spin" /> Cargando campañas...
          </div>
        ) : visible.length === 0 ? (
          <div className="py-12 text-center text-slate-500">
            {campaigns.length === 0 ? 'Todavía no hay campañas.' : 'Ninguna campaña coincide con los filtros.'}
          </div>
        ) : (
          <div className="grid gap-4">
            {visible.map((c) => {
              const st = STATUS[c.status] ?? STATUS.completed;
              const m = c.metrics;
              const progress = m && m.totalCalls > 0 ? Math.round((m.callsCompleted / m.totalCalls) * 100) : null;
              // Una finalizada sigue 'active' en CallShift, pero no tiene nada que pausar: solo se puede borrar.
              const canToggle = c.status !== 'completed';
              // Pausar siempre se puede; lanzar o reanudar necesita saldo.
              const toggleBlocked = noCredits && !c.active;
              const label = c.status === 'paused' && pausedForCredits.has(c.campaign_id) ? 'Pausada · sin créditos' : st.label;
              return (
                <div key={c.campaign_id} className="rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-900 truncate">{c.name || c.campaign_id}</p>
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ${st.cls}`}>{label}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {c.agent_name || c.agent_id} · {c.phone_number || '—'}
                        {c.launched_at ? <> · lanzada {formatDate(c.launched_at)}</> : c.created_at && <> · creada {formatDate(c.created_at)}</>}
                        {c.status === 'in_progress' && !!c.queued && <> · quedan {c.queued} en cola</>}
                        {c.status === 'scheduled' && c.scheduled_at && <> · se lanza {formatDate(c.scheduled_at)}</>}
                      </p>
                      {c.status === 'schedule_failed' && c.schedule_error && (
                        <p className="text-xs text-red-600 mt-1">{c.schedule_error}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {canToggle && (
                        <span title={toggleBlocked ? NO_CREDITS_HINT : undefined}>
                        <Button type="button" size="sm" variant="outline" onClick={() => toggle(c)} disabled={toggleBlocked || busy === c.campaign_id}>
                          {busy === c.campaign_id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : c.active ? (
                            <><Pause className="w-4 h-4 mr-1" />Pausar</>
                          ) : (
                            <><Play className="w-4 h-4 mr-1" />{c.status === 'paused' ? 'Reanudar' : 'Lanzar ahora'}</>
                          )}
                        </Button>
                        </span>
                      )}
                      <Button type="button" size="sm" variant="outline" onClick={() => setToDelete(c)} disabled={busy === c.campaign_id}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Contactos</p>
                      <p className="text-lg font-bold text-slate-800">{m?.totalCalls ?? c.contacts_total ?? '—'}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Llamadas hechas</p>
                      <p className="text-lg font-bold text-slate-800">{m?.callsCompleted ?? '—'}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-3">
                      <p className="text-xs text-slate-500">Contestadas</p>
                      <p className="text-lg font-bold text-emerald-700">{m?.reached ?? '—'}</p>
                    </div>
                  </div>
                  {progress !== null && (
                    <div className="mt-3 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: `${progress}%` }} />
                    </div>
                  )}
                  {!!c.skipped_total && (
                    <p className="text-xs text-slate-400 mt-2">{c.skipped_total} contactos descartados al cargar.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showNew && (
        <CallshiftNewCampaignModal
          clientId={clientId}
          agents={agents}
          phones={phones}
          onClose={() => setShowNew(false)}
          onLaunched={loadCampaigns}
        />
      )}

      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setToDelete(null)}>
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-800 mb-2">¿Borrar campaña?</h3>
            <p className="text-slate-600 text-sm mb-4">
              Se pausa &quot;{toDelete.name || toDelete.campaign_id}&quot;, se cancelan las llamadas que quedan pendientes y se
              borra. Las llamadas ya hechas siguen en el historial.
            </p>
            <div className="flex justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setToDelete(null)}>Cancelar</Button>
              <Button type="button" variant="destructive" onClick={confirmDelete} disabled={busy === toDelete.campaign_id}>
                {busy === toDelete.campaign_id ? 'Borrando...' : 'Borrar'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
