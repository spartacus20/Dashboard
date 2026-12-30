import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Bot, ChevronDown, ChevronRight, Folder, Search, X } from 'lucide-react';
import { fetchAgents } from '../../api';
import { fetchAgentFolders, type AgentFoldersInfo } from '../../services/api/agentFolders';
import type { CallshiftAgent, CallshiftPhone } from '../../services/api/callshift';
import type { UseBatchWorkspacesResult } from '../../hooks/useBatchWorkspaces';
import { Skeleton } from '../../components/ui/skeleton';
import { AgentChoice, RetellRoute } from './unifiedCampaigns';

// Primer paso de "Nueva campaña": elegir el agente entre TODOS los del cliente, de
// cualquier proveedor. Según el agente elegido se abre el formulario de siempre:
//   - CallShift → modal de campaña de CallShift
//   - Retell + campañas programadas habilitadas → modal de campaña programada
//   - Retell sin programadas → creación de lotes nativos
// El picker no lanza nada: solo decide a qué formulario ir y con qué agente.
// Al cliente se le muestra UNA lista de agentes ordenada por nombre, sin decir de qué
// proveedor es cada uno (los grupos de abajo solo llevan carga/errores por origen).
// Si el admin armó carpetas en el backoffice, la lista se muestra agrupada por carpeta
// (en su orden) y lo que no está en ninguna va a "Otros agentes".

interface PickerItem {
  key: string;
  choice: AgentChoice;
  disabled?: string; // motivo por el que no se puede elegir
  detail?: string; // workspace, solo si hay varios (para distinguir agentes homónimos)
}

interface PickerGroup {
  key: string;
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
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  // Carpetas: si fallan, la lista queda plana (agrupar es opcional, no bloquea).
  const [folderInfo, setFolderInfo] = useState<AgentFoldersInfo | null>(null);
  const [foldersLoading, setFoldersLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    setFoldersLoading(true);
    fetchAgentFolders(clientId)
      .then((info) => { if (alive) setFolderInfo(info); })
      .catch(() => { if (alive) setFolderInfo(null); })
      .finally(() => { if (alive) setFoldersLoading(false); });
    return () => { alive = false; };
  }, [clientId]);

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
            .map((a) => ({ id: a.agent_id, name: (a.agent_name || '').trim() || 'Agente sin nombre' }));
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
          loading: !w.agents?.length && batchWorkspaces.syncing,
          error: null,
          items: (w.agents ?? []).map((a) => ({
            key: `ws:${w.id}:${a.retell_agent_id}`,
            choice: { provider: 'retell', route: 'scheduled', workspaceId: w.id, agentId: a.retell_agent_id, agentName: a.name || 'Agente sin nombre' },
            detail: workspaces.length > 1 ? w.name : undefined,
          })),
        });
      });
      if (!workspaces.length) {
        out.push({
          key: 'ws:none',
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
          loading: !st || st.loading,
          error: st?.error ?? null,
          items: (st?.agents ?? []).map((a) => ({
            key: `native:${i}:${a.id}`,
            choice: { provider: 'retell', route: 'native', workspaceIndex: i, agentId: a.id, agentName: a.name },
            detail: nativeWorkspaceCount > 1 ? workspaceNameByIndex[i] || `Workspace ${i + 1}` : undefined,
          })),
        });
      }
    }
    return out;
  }, [callshift, retellRoute, workspaces, batchWorkspaces.syncing, batchWorkspaces.loading, batchWorkspaces.error, nativeAgents, nativeWorkspaceCount, workspaceNameByIndex]);

  // Una sola lista: elegibles primero, después por nombre.
  const allItems = useMemo(
    () =>
      groups
        .flatMap((g) => g.items)
        .sort(
          (a, b) =>
            Number(Boolean(a.disabled)) - Number(Boolean(b.disabled)) ||
            a.choice.agentName.localeCompare(b.choice.agentName, 'es', { sensitivity: 'base' }),
        ),
    [groups],
  );
  const term = search.trim().toLowerCase();
  const visibleItems = term ? allItems.filter((i) => i.choice.agentName.toLowerCase().includes(term)) : allItems;
  const anyLoading = groups.some((g) => g.loading) || foldersLoading;

  // Secciones por carpeta (solo las que tienen agentes visibles) + "Otros agentes".
  const sections = useMemo(() => {
    const folders = [...(folderInfo?.folders ?? [])].sort((a, b) => a.position - b.position);
    if (!folders.length) return null;
    const known = new Set(folders.map((f) => f.id));
    const byFolder = new Map<string, PickerItem[]>();
    const rest: PickerItem[] = [];
    for (const item of visibleItems) {
      const f = folderInfo?.assignments[item.choice.agentId];
      if (f && known.has(f)) {
        const list = byFolder.get(f) ?? [];
        list.push(item);
        byFolder.set(f, list);
      } else {
        rest.push(item);
      }
    }
    const out = folders
      .filter((f) => byFolder.has(f.id))
      .map((f) => ({ key: f.id, title: f.name, items: byFolder.get(f.id) as PickerItem[] }));
    if (rest.length) out.push({ key: '__otros', title: out.length ? 'Otros agentes' : '', items: rest });
    return out;
  }, [folderInfo, visibleItems]);

  const toggleSection = (key: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const renderItem = (item: PickerItem) => (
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
        {item.detail && <span className="block text-xs text-slate-400 truncate">{item.detail}</span>}
        {item.disabled && <span className="block text-xs text-slate-500">{item.disabled}</span>}
      </span>
      <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
    </button>
  );
  // El detalle técnico del error puede nombrar al proveedor: al cliente, mensaje genérico.
  const loadErrors = groups.filter((g) => g.error).map((g) => g.error as string);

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

        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
          {retellBlockedReason && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              {retellBlockedReason}
            </div>
          )}

          {loadErrors.length > 0 && (
            <div
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
              title={loadErrors.join('\n')}
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              No se pudieron cargar algunos agentes. Cerrá y volvé a abrir para reintentar.
            </div>
          )}

          {!foldersLoading && (sections ? (
            sections.map((sec) => {
              // Con búsqueda activa se muestran todas abiertas.
              const open = Boolean(term) || !collapsed.has(sec.key);
              return (
                <div key={sec.key}>
                  {sec.title && (
                    <button
                      type="button"
                      onClick={() => toggleSection(sec.key)}
                      className="mb-1.5 flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 hover:text-slate-700"
                    >
                      {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      <Folder className="w-3.5 h-3.5" />
                      <span className="flex-1 truncate">{sec.title}</span>
                      <span className="font-normal normal-case text-slate-400">{sec.items.length}</span>
                    </button>
                  )}
                  {open && <div className="space-y-1.5">{sec.items.map(renderItem)}</div>}
                </div>
              );
            })
          ) : (
            <div className="space-y-1.5">{visibleItems.map(renderItem)}</div>
          ))}

          {anyLoading && (
            // Agentes de mentira con la forma de los botones de la lista (menos si ya hay algunos).
            <div className="space-y-1.5" aria-busy="true" aria-label="Cargando">
              {Array.from({ length: allItems.length ? 2 : 5 }, (_, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-3">
                  <Skeleton className="w-4 h-4 shrink-0 rounded" />
                  <Skeleton className={`h-3.5 ${['w-1/2', 'w-2/3', 'w-2/5'][i % 3]}`} />
                  <Skeleton className="ml-auto w-4 h-4 shrink-0 rounded" />
                </div>
              ))}
            </div>
          )}

          {!anyLoading && term && visibleItems.length === 0 && allItems.length > 0 && (
            <p className="py-6 text-center text-sm text-slate-500">Ningún agente coincide con “{search.trim()}”.</p>
          )}

          {!anyLoading && allItems.length === 0 && loadErrors.length === 0 && !retellBlockedReason && (
            <p className="py-6 text-center text-sm text-slate-500">
              Tu cuenta todavía no tiene agentes para lanzar campañas. Contactá a soporte.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
