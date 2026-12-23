import { useEffect, useState } from 'react';
import { AlertCircle, Info, Megaphone, X } from 'lucide-react';
import {
  CallshiftCampaign, CallshiftCampaignResults, fetchCallshiftCampaignResults,
} from '../../services/api/callshift';
import { translateDisconnectionReason } from '../../lib/chartUtils';
import { Skeleton } from '../../components/ui/skeleton';
import { PROVIDER_BADGE, PROVIDER_LABEL, STATUS_META, UnifiedStatus, formatDateTime } from './unifiedCampaigns';

// Detalle de una campaña de CallShift. Arriba, lo que informa CallShift (contactos,
// llamadas hechas, contestadas, cola); abajo, el desglose de resultados según las
// llamadas registradas. El desglose depende de que cada llamada guarde su campaign_id:
// nuestra ingesta lo guarda, la de n8n (p. ej. gedco_001) no, y entonces se avisa.

// Motivos de corte de CallShift (metadata.ended_reason). Los de Retell los traduce chartUtils.
const CALLSHIFT_REASONS: Record<string, string> = {
  'customer-did-not-answer': 'No contestó',
  'customer-declined': 'Rechazó la llamada',
  'customer-busy': 'Línea ocupada',
  'customer-unavailable': 'No disponible',
  'customer-number-not-found': 'Número inexistente',
  'outbound-call-forbidden': 'Llamada saliente bloqueada',
  'customer-ended-call': 'El cliente cortó',
  'assistant-ended-call': 'El agente cortó',
  'voicemail': 'Buzón de voz',
  'silence-timed-out': 'Silencio prolongado',
  'exceeded-max-duration': 'Superó la duración máxima',
  'COMPLETED': 'Completada',
  sin_motivo: 'Sin motivo registrado',
};

function reasonLabel(reason: string): string {
  if (CALLSHIFT_REASONS[reason]) return CALLSHIFT_REASONS[reason];
  const retell = translateDisconnectionReason(reason);
  if (retell !== reason) return retell;
  const text = reason.replace(/[-_]+/g, ' ').trim().toLowerCase();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : reason;
}

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

const isoMs = (v: string | null) => (v ? new Date(v).getTime() : null);

export function CallshiftCampaignDetailModal({
  clientId,
  campaign,
  status,
  statusLabel,
  onClose,
}: {
  clientId: string;
  campaign: CallshiftCampaign;
  status: UnifiedStatus;
  statusLabel?: string;
  onClose: () => void;
}) {
  const [results, setResults] = useState<CallshiftCampaignResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    fetchCallshiftCampaignResults(clientId, campaign.campaign_id)
      .then((r) => { if (alive) setResults(r); })
      .catch((err) => { if (alive) setError(err instanceof Error ? err.message : 'No se pudieron cargar los resultados'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [clientId, campaign.campaign_id]);

  const m = campaign.metrics;
  const st = STATUS_META[status];
  const callsDone = m?.callsCompleted ?? 0;
  const efectivas = results?.by_status.efectiva ?? 0;
  const fallidas = results?.by_status.fallida ?? 0;
  const pct = (n: number) => (results && results.total ? Math.round((n / results.total) * 100) : 0);

  const details: { label: string; value: string }[] = [
    { label: 'Agente', value: campaign.agent_name || campaign.agent_id || '—' },
    { label: 'Número', value: campaign.phone_number || '—' },
    { label: 'Creada', value: formatDateTime(isoMs(campaign.created_at)) },
    { label: 'Lanzada', value: formatDateTime(isoMs(campaign.launched_at)) },
  ];
  if (campaign.status === 'scheduled' || campaign.status === 'schedule_failed') {
    details.push({ label: 'Programada para', value: formatDateTime(isoMs(campaign.scheduled_at)) });
  }
  if (campaign.created_by) details.push({ label: 'Creada por', value: campaign.created_by });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between px-6 pt-6 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="bg-violet-100 p-2.5 rounded-xl shrink-0">
              <Megaphone className="w-5 h-5 text-violet-600" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-slate-800 leading-tight">{campaign.name || campaign.campaign_id}</h3>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${PROVIDER_BADGE.callshift}`}>{PROVIDER_LABEL.callshift}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>{statusLabel ?? st.label}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5 font-mono break-all">{campaign.campaign_id}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {campaign.status === 'schedule_failed' && campaign.schedule_error && (
          <div className="mx-6 mb-4 flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />{campaign.schedule_error}
          </div>
        )}

        <div className="grid grid-cols-4 gap-3 px-6 pb-5">
          <div className="bg-slate-50 rounded-xl p-3 text-center border border-slate-100">
            <p className="text-xl font-bold text-slate-800">{(m?.totalCalls ?? campaign.contacts_total ?? 0).toLocaleString()}</p>
            <p className="text-xs text-slate-500 mt-0.5">Contactos</p>
          </div>
          <div className="bg-blue-50 rounded-xl p-3 text-center border border-blue-100">
            <p className="text-xl font-bold text-blue-700">{callsDone.toLocaleString()}</p>
            <p className="text-xs text-blue-500 mt-0.5">Llamadas hechas</p>
          </div>
          <div className="bg-emerald-50 rounded-xl p-3 text-center border border-emerald-100">
            <p className="text-xl font-bold text-emerald-700">{(m?.reached ?? 0).toLocaleString()}</p>
            <p className="text-xs text-emerald-500 mt-0.5">Contestadas</p>
          </div>
          <div className="bg-amber-50 rounded-xl p-3 text-center border border-amber-100">
            <p className="text-xl font-bold text-amber-700">{campaign.queued != null ? campaign.queued.toLocaleString() : '—'}</p>
            <p className="text-xs text-amber-500 mt-0.5">En cola</p>
          </div>
        </div>

        <div className="border-t border-slate-100 px-6 py-5 grid grid-cols-2 gap-x-8 gap-y-4">
          {details.map((d) => (
            <div key={d.label} className="min-w-0">
              <p className="text-xs font-semibold text-slate-400 uppercase mb-1">{d.label}</p>
              <p className="text-sm font-medium text-slate-700 break-words">{d.value}</p>
            </div>
          ))}
          {!!campaign.skipped_total && (
            <div className="col-span-2">
              <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Descartados al cargar</p>
              <p className="text-sm text-slate-700">
                {campaign.skipped_total.toLocaleString()} contactos (teléfono inválido, duplicados, lista &quot;no llamar&quot; o cuarentena)
              </p>
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 px-6 py-5 bg-slate-50/60">
          <p className="text-xs font-semibold text-slate-400 uppercase mb-3">Resultados de las llamadas</p>
          {loading ? (
            <div className="space-y-5" aria-busy="true" aria-label="Cargando">
              <div>
                <Skeleton className="h-3 w-full rounded-full" />
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-56" />
                </div>
                <Skeleton className="mt-2 h-3 w-64" />
              </div>
              <div>
                <Skeleton className="h-4 w-40 mb-2" />
                <div className="space-y-2">
                  {Array.from({ length: 4 }, (_, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <Skeleton className={`h-3.5 shrink-0 ${i % 2 ? 'w-32' : 'w-44'}`} />
                      <Skeleton className="h-2 flex-1 rounded-full" />
                      <Skeleton className="h-3.5 w-20 shrink-0" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : error ? (
            <p className="flex items-center gap-2 text-sm text-red-600"><AlertCircle className="w-4 h-4" />{error}</p>
          ) : !results || results.total === 0 ? (
            <p className="flex items-start gap-2 text-sm text-slate-500">
              <Info className="w-4 h-4 mt-0.5 shrink-0" />
              {callsDone > 0
                ? 'Las llamadas de esta cuenta no registran a qué campaña pertenecen, así que no podemos mostrar el desglose. Las podés ver en Grabaciones.'
                : 'Todavía no hay llamadas registradas de esta campaña.'}
            </p>
          ) : (
            <div className="space-y-5">
              <div>
                <div className="flex h-3 overflow-hidden rounded-full bg-slate-200">
                  <div className="bg-emerald-500" style={{ width: `${pct(efectivas)}%` }} />
                  <div className="bg-red-400" style={{ width: `${pct(fallidas)}%` }} />
                </div>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <span className="text-emerald-700">Efectivas <strong>{efectivas.toLocaleString()}</strong> ({pct(efectivas)}%)</span>
                  <span className="text-red-600">Fallidas <strong>{fallidas.toLocaleString()}</strong> ({pct(fallidas)}%)</span>
                  {results.avg_effective_duration_s != null && (
                    <span className="text-slate-600">Duración media de las efectivas <strong>{formatSeconds(results.avg_effective_duration_s)}</strong></span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {results.total.toLocaleString()} llamadas registradas
                  {results.first_call_at && <> · de {formatDateTime(isoMs(results.first_call_at))} a {formatDateTime(isoMs(results.last_call_at))}</>}
                </p>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-700 mb-2">Motivo de finalización</p>
                <div className="space-y-1.5">
                  {results.end_reasons.map((r) => (
                    <div key={r.reason} className="flex items-center gap-3 text-sm">
                      <span className="w-48 shrink-0 truncate text-slate-600" title={r.reason}>{reasonLabel(r.reason)}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <span className="block h-full bg-violet-400" style={{ width: `${pct(r.count)}%` }} />
                      </span>
                      <span className="w-20 shrink-0 text-right text-slate-500">{r.count.toLocaleString()} · {pct(r.count)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
