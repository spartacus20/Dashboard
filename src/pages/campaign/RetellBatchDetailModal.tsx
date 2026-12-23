import { useEffect, useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { fetchAgentIdForBatch } from '../../api';
import { formatScheduledDate } from '../../lib/formatScheduled';
import { Skeleton } from '../../components/ui/skeleton';
import { STATUS_META, UnifiedStatus, type RetellBatchWithWorkspace } from './unifiedCampaigns';

// Detalle de un lote nativo de Retell (antes vivía dentro de Campaign.tsx).
// El agente no viene en la lista de lotes: se pide al abrir el detalle.
export function RetellBatchDetailModal({
  clientId,
  batch,
  status,
  workspaceName,
  onClose,
}: {
  clientId: string;
  batch: RetellBatchWithWorkspace;
  status: UnifiedStatus;
  workspaceName: string | null;
  onClose: () => void;
}) {
  const [agent, setAgent] = useState<{ agent_id: string | null; agent_name: string | null } | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    setAgent(undefined);
    fetchAgentIdForBatch(clientId, batch.batch_call_id, batch.workspace_index).then((r) => {
      if (alive) setAgent(r);
    });
    return () => { alive = false; };
  }, [clientId, batch.batch_call_id, batch.workspace_index]);

  const total = Number(batch.total_task_count ?? batch.total ?? 0);
  const sent = Number(batch.sent ?? 0);
  const pickedUp = Number(batch.picked_up ?? 0);
  const completed = Number(batch.completed ?? 0);
  const st = STATUS_META[status];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex items-center gap-3">
            <div className="bg-blue-100 p-2.5 rounded-xl">
              <Megaphone className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-800 leading-tight">{batch.name || batch.batch_call_id}</h3>
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${st.cls}`}>{st.label}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 font-mono">{batch.batch_call_id}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 transition-colors shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-3 px-6 pb-5">
          <div className="bg-slate-50 rounded-xl p-3 text-center border border-slate-100">
            <p className="text-xl font-bold text-slate-800">{total.toLocaleString()}</p>
            <p className="text-xs text-slate-500 mt-0.5">Total</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-3 text-center border border-blue-100">
            <p className="text-xl font-bold text-blue-700">{sent.toLocaleString()}</p>
            <p className="text-xs text-blue-500 mt-0.5">Enviadas</p>
          </div>
          <div className="bg-amber-50 rounded-xl p-3 text-center border border-amber-100">
            <p className="text-xl font-bold text-amber-700">{pickedUp.toLocaleString()}</p>
            <p className="text-xs text-amber-500 mt-0.5">Contestadas</p>
          </div>
          <div className="bg-emerald-50 rounded-xl p-3 text-center border border-emerald-100">
            <p className="text-xl font-bold text-emerald-700">{completed.toLocaleString()}</p>
            <p className="text-xs text-emerald-500 mt-0.5">Completadas</p>
          </div>
        </div>

        <div className="border-t border-slate-100 px-6 py-5 grid grid-cols-2 gap-x-8 gap-y-4">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Workspace</p>
            <p className="text-sm font-medium text-slate-700">{workspaceName || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Desde número</p>
            <p className="text-sm font-medium text-slate-700">{batch.from_number || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Zona horaria</p>
            <p className="text-sm font-medium text-slate-700">{batch.timezone || '—'}</p>
          </div>
          {batch.scheduled_timestamp != null && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Programado</p>
              <p className="text-sm font-medium text-slate-700">
                {formatScheduledDate(batch.scheduled_timestamp, batch.timezone) ?? '—'}
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 px-6 py-4 bg-slate-50/60">
          <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Agente</p>
          {agent === undefined ? (
            <div className="space-y-1.5" aria-busy="true" aria-label="Cargando">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-64 max-w-full" />
            </div>
          ) : agent.agent_id ? (
            <div>
              {agent.agent_name && <p className="text-sm font-semibold text-slate-700 mb-0.5">{agent.agent_name}</p>}
              <p className="text-xs font-mono text-slate-400 break-all">{agent.agent_id}</p>
            </div>
          ) : (
            <p className="text-sm text-slate-400">—</p>
          )}
        </div>
      </div>
    </div>
  );
}
