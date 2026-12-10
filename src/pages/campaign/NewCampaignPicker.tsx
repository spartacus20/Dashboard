import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Bot, ChevronRight, Loader2, Search, X } from 'lucide-react';
import { fetchAgents } from '../../api';
import type { CallshiftAgent, CallshiftPhone } from '../../services/api/callshift';
import type { UseBatchWorkspacesResult } from '../../hooks/useBatchWorkspaces';
import { AgentChoice, PROVIDER_BADGE, PROVIDER_LABEL, RetellRoute } from './unifiedCampaigns';

// Primer paso de "Nueva campaña": elegir el agente entre TODOS los del cliente, de
// cualquier proveedor. Según el agente elegido se abre el formulario de siempre:
//   - CallShift → modal de campaña de CallShift
//   - Retell + campañas programadas habilitadas → modal de campaña programada
//   - Retell sin programadas → creación de lotes nativos
// El picker no lanza nada: solo decide a qué formulario ir y con qué agente.

interface PickerItem {
  key: string;
  choice: AgentChoice;
  disabled?: string; // motivo por el que no se puede elegir
}

interface PickerGroup {
  key: string;
  provider: 'callshift' | 'retell';
  title: string;
  loading: boolean;
  error: string | null;
  items: PickerItem[];
}

export function NewCampaignPicker({
  clientId,
  callshift,
  retellRoute,
  retellBlockedReason,
  nativeWorkspaceCount,
  workspaceNameByIndex,
  batchWorkspaces,
  onClose,
  onPick,
}: {
  clientId: string;
  /** Agentes y números de CallShift (null = el cliente no tiene CallShift). */
  callshift: { agents: CallshiftAgent[]; phones: CallshiftPhone[]; loading: boolean; error: string | null } | null;
  /** null = el cliente no puede lanzar con Retell. */
  retellRoute: RetellRoute | null;
  /** Si tiene Retell pero no puede lanzar (p. ej. créditos sin programadas habilitadas). */
  retellBlockedReason?: string | null;
  nativeWorkspaceCount: number;
  workspaceNameByIndex: Record<number, string>;
  batchWorkspaces: UseBatchWorkspacesResult;
  onClose: () => void;
  onPick: (choice: AgentChoice) => void;
}) {
  const [search, setSearch] = useState('');

  // Lotes nativos: agentes de cada workspace (una consulta por workspace).
  const [nativeAgents, setNativeAgents] = useState<Record<number, { loading: boolean; error: string | null; agents: { id: string; name: string }[] }>>({});
  useEffect(() => {
    if (retellRoute !== 'native') return;
    let alive = true;
    for (let i = 0; i < nativeWorkspaceCount; i++) {
      setNativeAgents((prev) => ({ ...prev, [i]: { loading: true, error: null, agents: prev[i]?.agents ?? [] } }));
      fetchAgents(clientId, i)
        .then((list) => {
          if (!alive) return;
          const agents = (list || [])
            .filter((a) => a.agent_id)
            .map((a) => ({ id: a.agent_id, name: (a.agent_name || '').trim() || a.agent_id }));
          setNativeAgents((prev) => ({ ...prev, [i]: { loading: false, error: null, agents } }));
        })
        .catch((err) => {
          if (!alive) return;
          setNativeAgents((prev) => ({
            ...prev,
            [i]: { loading: false, error: err instanceof Error ? err.message : 'No se pudieron cargar los agentes', agents: [] },
          }));
        });
    }
    return () => { alive = false; };
  }, [clientId, retellRoute, nativeWorkspaceCount]);

  // Programadas: importar agentes de los workspaces que todavía no los tienen.
  const { workspaces, ensureSynced } = batchWorkspaces;
  useEffect(() => {
    if (retellRoute !== 'scheduled') return;
    workspaces.filter((w) => !w.agents?.length).forEach((w) => void ensureSynced(w.id));
    // Solo al abrir y cuando llega la lista de workspaces; ensureSynced evita duplicados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [retellRoute, workspaces.length]);

  const groups = useMemo<PickerGroup[]>(() => {
    const out: PickerGroup[] = [];
    if (callshift) {
      const noPhones = !callshift.loading && callshift.phones.length === 0;
      out.push({
        key: 'callshift',
        provider: 'callshift',
        title: PROVIDER_LABEL.callshift,
        loading: callshift.loading,
        error: callshift.error,
        items: callshift.agents.map((a) => ({
          key: `cs:${a.agent_id}`,
          choice: { provider: 'callshift', agentId: a.agent_id, agentName: a.name || a.agent_id },
          disabled: noPhones ? 'Tu cuenta todavía no tiene un número asignado' : undefined,
        })),
      });
    }
    if (retellRoute === 'scheduled') {
      workspaces.forEach((w) => {
        out.push({
          key: `ws:${w.id}`,
          provider: 'retell',
          title: workspaces.length > 1 ? `${PROVIDER_LABEL.retell} · ${w.name}` : PROVIDER_LABEL.retell,
          loading: !w.agents?.length && batchWorkspaces.syncing,
          error: null,
          items: (w.agents ?? []).map((a) => ({
            key: `ws:${w.id}:${a.retell_agent_id}`,
            choice: { provider: 'retell', route: 'scheduled', workspaceId: w.id, agentId: a.retell_agent_id, agentName: a.name || a.retell_agent_id },
          })),
        });
      });
      if (!workspaces.length) {
        out.push({
          key: 'ws:none',
          provider: 'retell',
          title: PROVIDER_LABEL.retell,
          loading: batchWorkspaces.loading,
          error: batchWorkspaces.error,
          items: [],
        });
      }
    } else if (retellRoute === 'native') {
      for (let i = 0; i < nativeWorkspaceCount; i++) {
        const st = nativeAgents[i];
        out.push({
          key: `native:${i}`,
          provider: 'retell',
          title: nativeWorkspaceCount > 1
            ? `${PROVIDER_LABEL.retell} · ${workspaceNameByIndex[i] || `Workspace ${i + 1}`}`
            : PROVIDER_LABEL.retell,
          loading: !st || st.loading,
          error: st?.error ?? null,
          items: (st?.agents ?? []).map((a) => ({
            key: `native:${i}:${a.id}`,
            choice: { provider: 'retell', route: 'native', workspaceIndex: i, agentId: a.id, agentName: a.name },
          })),
        });
      }
    }
    return out;
  }, [callshift, retellRoute, workspaces, batchWorkspaces.syncing, batchWorkspaces.loading, batchWorkspaces.error, nativeAgents, nativeWorkspaceCount, workspaceNameByIndex]);

  const term = search.trim().toLowerCase();
  const visibleGroups = groups
    .map((g) => ({ ...g, items: term ? g.items.filter((i) => i.choice.agentName.toLowerCase().includes(term)) : g.items }))
    .filter((g) => !term || g.items.length > 0 || g.loading);
  const totalAgents = groups.reduce((n, g) => n + g.items.length, 0);
  const anyLoading = groups.some((g) => g.loading);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between px-6 pt-6 pb-3">
          <div>
            <h3 className="text-lg font-bold text-slate-800">Nueva campaña</h3>
            <p className="text-sm text-slate-500">Elegí el agente que va a hacer las llamadas.</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar agente"
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-5">
          {retellBlockedReason && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              {retellBlockedReason}
            </div>
          )}

          {visibleGroups.map((g) => (
            <div key={g.key}>
              <div className="mb-2 flex items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${PROVIDER_BADGE[g.provider]}`}>{g.title}</span>
                {g.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
              </div>
              {g.error && <p className="text-sm text-red-600">{g.error}</p>}
              {!g.loading && !g.error && g.items.length === 0 && (
                <p className="text-sm text-slate-400">{term ? 'Ningún agente coincide.' : 'No hay agentes.'}</p>
              )}
              <div className="space-y-1.5">
                {g.items.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    disabled={Boolean(item.disabled)}
                    title={item.disabled}
                    onClick={() => onPick(item.choice)}
                    className="w-full flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-left hover:border-blue-400 hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-slate-200 transition-colors"
                  >
                    <Bot className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-medium text-slate-800 truncate">{item.choice.agentName}</span>
                      {item.disabled && <span className="block text-xs text-slate-500">{item.disabled}</span>}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))}

          {!anyLoading && totalAgents === 0 && !retellBlockedReason && (
            <p className="py-6 text-center text-sm text-slate-500">
              Tu cuenta todavía no tiene agentes para lanzar campañas. Contactá a soporte.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
