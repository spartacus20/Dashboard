import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, Loader2, X } from 'lucide-react';
import {
  BatchCampaign, BatchCampaignTask, BatchTasksBreakdown, BatchWorkspace, SYSTEM_ERROR_REASON,
  UnansweredTaskRow, fetchBatchCampaignTasks, fetchBatchTasksBreakdown, fetchUnansweredTasks,
} from '../../services/api/batchCampaigns';
import { Skeleton, SkeletonTableRows } from '../../components/ui/skeleton';

// Detalle de una "campaña programada" (servicio propio de lotes): estado de las
// llamadas, reintentos, ventana horaria y descarga de las no atendidas.
// Antes vivía dentro de BatchCampaignsTab; ahora lo abre el historial unificado.

const STATUS_BADGE: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  planned: 'bg-amber-100 text-amber-700',
  ongoing: 'bg-blue-100 text-blue-800',
  paused: 'bg-orange-100 text-orange-700',
  sent: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
};

function formatScheduled(campaign: BatchCampaign): string | null {
  if (!campaign.scheduled_at) return null;
  return new Date(campaign.scheduled_at).toLocaleString('es-ES', {
    day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit',
  });
}

// ── Modal de detalle ────────────────────────────────────────

const SEVERITY_DOT: Record<string, string> = {
  success: 'bg-emerald-500',
  info: 'bg-blue-500',
  warning: 'bg-amber-500',
  error: 'bg-red-500',
};

const TASK_STATUS_LABEL: Record<string, string> = {
  pending: 'Pendientes de reintento',
  queued: 'En cola',
  dialing: 'Marcando',
  in_call: 'En llamada',
  completed: 'Completadas',
  failed: 'Fallidas',
  cancelled: 'Canceladas',
};

const TASK_ROW_STATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Reintento programado', cls: 'bg-amber-100 text-amber-700' },
  queued: { label: 'En cola', cls: 'bg-slate-100 text-slate-600' },
  dialing: { label: 'Marcando', cls: 'bg-blue-100 text-blue-700' },
  in_call: { label: 'En llamada', cls: 'bg-blue-100 text-blue-800' },
  completed: { label: 'Completada', cls: 'bg-emerald-100 text-emerald-700' },
  failed: { label: 'Fallida', cls: 'bg-red-100 text-red-700' },
  cancelled: { label: 'Cancelada', cls: 'bg-slate-100 text-slate-500' },
};

const TASKS_PAGE = 100;

function callDuration(task: BatchCampaignTask): string {
  if (!task.started_at || !task.ended_at) return '—';
  const secs = Math.max(0, Math.round((new Date(task.ended_at).getTime() - new Date(task.started_at).getTime()) / 1000));
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function callTime(task: BatchCampaignTask): string {
  const ts = task.started_at ?? task.updated_at;
  return new Date(ts).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

const WINDOW_DAY_ES: Record<string, string> = {
  Monday: 'Lun', Tuesday: 'Mar', Wednesday: 'Mié', Thursday: 'Jue',
  Friday: 'Vie', Saturday: 'Sáb', Sunday: 'Dom',
};

function minutesToHHMM(mins: number): string {
  return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
}

function formatWindow(cw: NonNullable<BatchCampaign['call_window']>): string {
  const days = cw.day.map(d => WINDOW_DAY_ES[d] ?? d).join(', ');
  const ranges = cw.windows.map(w => `${minutesToHHMM(w.start)}–${minutesToHHMM(w.end)}`).join(' y ');
  return `${days} · ${ranges} (${cw.timezone})`;
}

function retrySummary(c: BatchCampaign): string {
  const min = (s: number | null | undefined) => (s ? `${Math.round(s / 60)}m` : null);
  const parts = [
    min(c.retry_delay_voicemail) && `buzón ${min(c.retry_delay_voicemail)}`,
    min(c.retry_delay_no_answer) && `no contesta ${min(c.retry_delay_no_answer)}`,
    min(c.retry_delay_busy) && `ocupado ${min(c.retry_delay_busy)}`,
  ].filter(Boolean);
  // max_retry_attempts del backend = intentos TOTALES (incluye la llamada inicial).
  // Se muestra como reintentos = total − 1 para alinear con el formulario de creación.
  if (c.max_retry_attempts === 1) return 'Sin reintentos (1 sola llamada)';
  if (!c.max_retry_attempts && !parts.length) return 'Config del workspace';
  const total = c.max_retry_attempts ?? 3;
  const retries = Math.max(0, total - 1);
  return `${retries} reintento${retries !== 1 ? 's' : ''} (hasta ${total} llamadas)${parts.length ? ' · ' + parts.join(' · ') : ''}`;
}

// Arma y descarga un CSV compatible con el importador de "Nueva campaña"
// (columna phone_number + las variables dinámicas originales) — así el archivo
// se puede volver a subir directo para relanzar solo a estos contactos.
function downloadUnansweredCsv(rows: UnansweredTaskRow[], filenameBase: string) {
  const varKeys = [...new Set(rows.flatMap(r => Object.keys(r.dynamic_variables ?? {})))];
  const headers = ['phone_number', ...varKeys];
  const escapeCsv = (val: unknown) => {
    if (val == null) return '';
    const str = String(val);
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csvLines = [
    headers.map(escapeCsv).join(','),
    ...rows.map(r => [r.to_number, ...varKeys.map(k => r.dynamic_variables?.[k])].map(escapeCsv).join(',')),
  ];
  const csvContent = csvLines.join('\n');

  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenameBase}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Botón + menú para descargar las tasks no atendidas: todas, por motivo puntual,
// o los errores de sistema (número inválido, etc. — separados porque reintentarlos
// no suele tener sentido). Cada opción arma un CSV listo para re-subir a una
// campaña nueva.
function DownloadFailedMenu({ clientId, campaign, breakdown }: {
  clientId: string;
  campaign: BatchCampaign;
  breakdown: BatchTasksBreakdown;
}) {
  const [open, setOpen] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  // Fallback defensivo: si el batch service desplegado todavía no manda
  // picked_up_reasons (campo nuevo), no debe romper el render — mostraría todos
  // los motivos como "descargables" en vez de crashear la pantalla entera.
  const pickedUpReasons = breakdown.picked_up_reasons ?? [];
  const failReasons = breakdown.disconnection_breakdown.filter(
    ({ reason }) => !pickedUpReasons.includes(reason)
  );
  const hasSystemErrors = breakdown.top_errors.length > 0;
  if (!failReasons.length && !hasSystemErrors) return null;

  const download = async (reason: string | undefined, key: string, filenameSuffix: string) => {
    setOpen(false);
    setDownloadingKey(key);
    setDownloadError(null);
    try {
      const rows = await fetchUnansweredTasks(clientId, campaign.id, reason);
      if (rows.length) downloadUnansweredCsv(rows, `${campaign.name}_${filenameSuffix}`);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Error al descargar');
    } finally {
      setDownloadingKey(null);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        disabled={downloadingKey !== null}
        className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-50 flex items-center gap-1.5 disabled:opacity-50"
      >
        {downloadingKey ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
        Descargar fallidas
        <ChevronDown className="w-3.5 h-3.5" />
      </button>
      {downloadError && <p className="text-xs text-red-600 mt-1">{downloadError}</p>}
      {open && (
        <div className="absolute right-0 mt-1 w-64 bg-white border border-slate-200 rounded-lg shadow-lg z-30 overflow-hidden">
          <button
            onClick={() => download(undefined, 'all', 'fallidas')}
            className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            Todas las fallidas
          </button>
          {failReasons.length > 0 && <div className="border-t border-slate-100" />}
          {failReasons.map(({ reason, count }) => (
            <button
              key={reason}
              onClick={() => download(reason, reason, breakdown.reason_info[reason]?.label ?? reason)}
              className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between gap-2"
            >
              <span>{breakdown.reason_info[reason]?.label ?? reason}</span>
              <span className="text-xs text-slate-400">{count}</span>
            </button>
          ))}
          {hasSystemErrors && (
            <>
              <div className="border-t border-slate-100" />
              <button
                onClick={() => download(SYSTEM_ERROR_REASON, SYSTEM_ERROR_REASON, 'errores_sistema')}
                className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Errores del sistema (número inválido, etc.)
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function BatchCampaignDetailModal({ clientId, campaign, statusLabel, workspace, onClose }: {
  clientId: string;
  campaign: BatchCampaign;
  statusLabel: string;
  workspace: BatchWorkspace | null;
  onClose: () => void;
}) {
  const workspaceName = workspace?.name ?? 'Workspace';
  const agentName = campaign.override_agent_id
    ? (workspace?.agents?.find(a => a.retell_agent_id === campaign.override_agent_id)?.name ?? campaign.override_agent_id)
    : 'Por defecto del workspace';
  const successPct = campaign.sent > 0 ? Math.round((campaign.successful / campaign.sent) * 100) : 0;
  const [breakdown, setBreakdown] = useState<BatchTasksBreakdown | null>(null);
  const [tasks, setTasks] = useState<BatchCampaignTask[]>([]);
  const [pagesLoaded, setPagesLoaded] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Resumen + lista de llamadas, refrescados juntos cada 5s (se re-piden las
  // páginas ya cargadas, así las filas visibles se actualizan en vivo).
  useEffect(() => {
    let alive = true;
    const fetchIt = () => {
      fetchBatchTasksBreakdown(clientId, campaign.id)
        .then(d => { if (alive) { setBreakdown(d); setError(null); } })
        .catch(err => { if (alive) setError(err instanceof Error ? err.message : 'Error'); });
      fetchBatchCampaignTasks(clientId, campaign.id, { limit: pagesLoaded * TASKS_PAGE, offset: 0 })
        .then(list => { if (alive) setTasks(list); })
        .catch(() => { /* la lista no bloquea el resumen */ });
    };
    fetchIt();
    const timer = setInterval(fetchIt, 5000);
    return () => { alive = false; clearInterval(timer); };
  }, [clientId, campaign.id, pagesLoaded]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      setPagesLoaded(p => p + 1); // el efecto re-pide con el límite ampliado
    } finally {
      setLoadingMore(false);
    }
  };

  const scheduled = formatScheduled(campaign);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 border-b border-slate-200 flex items-start justify-between gap-4 sticky top-0 bg-white rounded-t-xl z-20">
          <div>
            <h4 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              {campaign.name}
              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_BADGE[campaign.status] ?? 'bg-slate-100 text-slate-700'}`}>
                {statusLabel}
              </span>
            </h4>
            <p className="text-sm text-slate-500">
              {workspaceName} · creada {new Date(campaign.created_at).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
          )}

          {/* Métricas principales */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-center">
              <div className="text-xl font-semibold text-slate-800">{campaign.total_tasks}</div>
              <div className="text-xs text-slate-500">Contactos</div>
            </div>
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-100 text-center">
              <div className="text-xl font-semibold text-blue-700">{campaign.sent}</div>
              <div className="text-xs text-slate-500">Llamadas hechas</div>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-100 text-center">
              <div className="text-xl font-semibold text-emerald-700">{campaign.picked_up}</div>
              <div className="text-xs text-slate-500">Atendidas</div>
            </div>
            <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-center">
              <div className="text-xl font-semibold text-red-600">{campaign.failed}</div>
              <div className="text-xs text-slate-500">Fallidas</div>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-center col-span-2 sm:col-span-1">
              <div className="text-xl font-semibold text-slate-800">{successPct}%</div>
              <div className="text-xs text-slate-500">Efectividad</div>
            </div>
          </div>

          {/* Configuración de la campaña */}
          <div>
            <h5 className="text-sm font-semibold text-slate-700 mb-2">Configuración</h5>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Número de origen</p>
                <p className="text-sm font-medium text-slate-700 break-words">{campaign.from_number}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Agente</p>
                <p className="text-sm font-medium text-slate-700 break-words" title={agentName}>{agentName}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Lanzamiento</p>
                <p className="text-sm font-medium text-slate-700">{scheduled ? `Programada ${scheduled}` : 'Inmediato'}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Franja horaria</p>
                <p className="text-sm font-medium text-slate-700">{campaign.call_window ? formatWindow(campaign.call_window) : 'Sin restricción'}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Reintentos</p>
                <p className="text-sm font-medium text-slate-700">{retrySummary(campaign)}</p>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Simultáneas máx.</p>
                <p className="text-sm font-medium text-slate-700">{campaign.max_concurrency ?? 'Sin tope propio'}</p>
              </div>
            </div>
          </div>

          {!breakdown ? (
            <div className="space-y-5" aria-busy="true" aria-label="Cargando">
              <div className="flex justify-end">
                <Skeleton className="h-8 w-44 rounded-lg" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2">
                    <Skeleton className="h-6 w-10" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-44" />
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <Skeleton className="w-2 h-2 rounded-full shrink-0" />
                    <Skeleton className={`h-3.5 ${i % 2 ? 'w-1/3' : 'w-1/2'}`} />
                    <Skeleton className="ml-auto h-3.5 w-8" />
                  </div>
                ))}
              </div>
              <div>
                <Skeleton className="h-4 w-40 mb-2" />
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50">
                      <tr className="text-left text-slate-500 border-b border-slate-200">
                        <th className="px-3 py-2 font-medium">Número</th>
                        <th className="px-3 py-2 font-medium">Estado</th>
                        <th className="px-3 py-2 font-medium">Resultado</th>
                        <th className="px-3 py-2 font-medium text-center">Intentos</th>
                        <th className="px-3 py-2 font-medium text-right">Duración</th>
                        <th className="px-3 py-2 font-medium text-right">Hora</th>
                      </tr>
                    </thead>
                    <tbody>
                      <SkeletonTableRows rows={5} cols={6} cellClassName="px-3 py-2.5" />
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex justify-end">
                <DownloadFailedMenu clientId={clientId} campaign={campaign} breakdown={breakdown} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Object.entries(breakdown.tasks)
                  .filter(([, count]) => count > 0)
                  .map(([status, count]) => (
                    <div key={status} className="p-3 rounded-lg border border-slate-200 bg-slate-50">
                      <div className="text-xl font-semibold text-slate-800">{count}</div>
                      <div className="text-xs text-slate-500">{TASK_STATUS_LABEL[status] ?? status}</div>
                    </div>
                  ))}
              </div>

              {breakdown.disconnection_breakdown.length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-slate-700 mb-2">Resultado de las llamadas</h5>
                  <div className="space-y-1.5">
                    {breakdown.disconnection_breakdown.map(({ reason, count }) => {
                      const info = breakdown.reason_info[reason];
                      return (
                        <div key={reason} className="flex items-center gap-2 text-sm" title={info?.cause ?? ''}>
                          <span className={`w-2 h-2 rounded-full flex-shrink-0 ${SEVERITY_DOT[info?.severity ?? 'info']}`} />
                          <span className="text-slate-700 flex-1">{info?.label ?? reason}</span>
                          <span className="text-slate-500 font-medium">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {breakdown.top_errors.length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-slate-700 mb-2">Errores más frecuentes</h5>
                  <div className="space-y-1">
                    {breakdown.top_errors.map(({ message, count }) => (
                      <div key={message} className="flex items-start gap-2 text-xs bg-red-50 border border-red-100 rounded-lg p-2">
                        <span className="text-red-700 flex-1 break-all">{message}</span>
                        <span className="text-red-600 font-semibold">×{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Lista de llamadas individuales (como el detalle de batch de Retell) */}
              {tasks.length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-slate-700 mb-2">
                    Llamadas <span className="text-slate-400 font-normal">({campaign.total_tasks} en total)</span>
                  </h5>
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto max-h-80 overflow-y-auto">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0 bg-slate-50 z-10">
                          <tr className="text-left text-slate-500 border-b border-slate-200">
                            <th className="px-3 py-2 font-medium">Número</th>
                            <th className="px-3 py-2 font-medium">Estado</th>
                            <th className="px-3 py-2 font-medium">Resultado</th>
                            <th className="px-3 py-2 font-medium text-center">Intentos</th>
                            <th className="px-3 py-2 font-medium text-right">Duración</th>
                            <th className="px-3 py-2 font-medium text-right">Hora</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tasks.map(t => {
                            const st = TASK_ROW_STATUS[t.status] ?? { label: t.status, cls: 'bg-slate-100 text-slate-600' };
                            const info = t.disconnection_reason ? breakdown.reason_info[t.disconnection_reason] : null;
                            return (
                              <tr key={t.id} className="border-b border-slate-100 hover:bg-slate-50">
                                <td className="px-3 py-2 text-slate-700 whitespace-nowrap font-medium">{t.to_number}</td>
                                <td className="px-3 py-2 whitespace-nowrap">
                                  <span className={`px-1.5 py-0.5 rounded-full font-medium ${st.cls}`}>{st.label}</span>
                                </td>
                                <td className="px-3 py-2 text-slate-600 whitespace-nowrap" title={info?.cause ?? t.error ?? ''}>
                                  {info ? (
                                    <span className="inline-flex items-center gap-1.5">
                                      <span className={`w-1.5 h-1.5 rounded-full ${SEVERITY_DOT[info.severity] ?? 'bg-slate-400'}`} />
                                      {info.label}
                                    </span>
                                  ) : t.error ? (
                                    <span className="text-red-600 truncate inline-block max-w-[200px] align-bottom">{t.error}</span>
                                  ) : '—'}
                                </td>
                                <td className="px-3 py-2 text-center text-slate-500">{t.attempts}</td>
                                <td className="px-3 py-2 text-right text-slate-600 tabular-nums">{callDuration(t)}</td>
                                <td className="px-3 py-2 text-right text-slate-500 whitespace-nowrap">{callTime(t)}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    {tasks.length >= pagesLoaded * TASKS_PAGE && tasks.length < campaign.total_tasks && (
                      <button
                        onClick={loadMore}
                        disabled={loadingMore}
                        className="w-full px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border-t border-slate-200 disabled:opacity-50"
                      >
                        Cargar más ({tasks.length} de {campaign.total_tasks})
                      </button>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
