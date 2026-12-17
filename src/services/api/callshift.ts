import { BASE_URL } from './config';
import { authedFetch } from './http';

// Campañas de CallShift del cliente (backend: /api/callshift/:clientId/...).
// El backend solo devuelve lo que cuelga de los agentes asignados al cliente desde
// gestion_dashboard; la API key de CallShift nunca llega al navegador.

export interface CallshiftStatus {
  enabled: boolean;
  agents: number;
}

export interface CallshiftAgent {
  agent_id: string;
  name: string | null;
}

export interface CallshiftPhone {
  phone_id: string;
  phone_number: string | null;
  agent_id: string;
  agent_name: string | null;
}

export type CallshiftCampaignStatus =
  | 'in_progress'
  | 'scheduled'
  | 'schedule_failed'
  | 'paused'
  | 'draft'
  | 'completed';

export interface CallshiftCampaign {
  campaign_id: string;
  name: string | null;
  status: CallshiftCampaignStatus;
  active: boolean;
  agent_id: string | null;
  agent_name: string | null;
  phone_id: string | null;
  phone_number: string | null;
  metrics: { totalCalls: number; reached: number; callsCompleted: number } | null;
  /** Llamadas que quedan en cola (READY + IN_PROGRESS + SCHEDULED). null = no se pudo leer. */
  queued: number | null;
  /** Cuándo empezó a llamar: activación desde el Dashboard o primera carga en CallShift. */
  launched_at: string | null;
  scheduled_at: string | null;
  schedule_error: string | null;
  contacts_total: number | null;
  skipped_total: number | null;
  created_at: string | null;
  created_by: string | null;
}

export interface CallshiftContactInput {
  phone_number: string;
  first_name?: string;
  last_name?: string;
  metadata?: Record<string, string>;
}

export interface SkippedContact {
  index: number;
  phone_number: string | null;
  reason: 'telefono_invalido' | 'no_llamar' | 'duplicado' | 'metadata_no_es_objeto' | 'cuarentena';
  /** Solo en 'cuarentena': tipificación de la llamada que lo bloquea y hasta cuándo. */
  end_reason?: string;
  blocked_until?: string;
}

export interface LaunchResult {
  campaign_id: string;
  name: string;
  active: boolean;
  status: 'in_progress' | 'scheduled' | 'draft';
  scheduled_at: string | null;
  contacts_pushed: number;
  skipped: SkippedContact[];
  webhook: CampaignWebhookCheck;
}

// verified=false → las llamadas del agente se registran en otro sistema (no se
// cambió a dónde avisa); la campaña se lanzó igual y `warning` lo explica.
export interface CampaignWebhookCheck {
  verified: boolean;
  managed: boolean;
  agent_repaired: boolean;
  warning: string | null;
}

// Error con los datos extra que manda el backend en fallos parciales.
export class CallshiftApiError extends Error {
  code?: string;
  campaignId?: string;
  contactsPushed?: number;
  skipped?: SkippedContact[];
  constructor(message: string, data: Record<string, unknown>) {
    super(message);
    this.code = data.code as string | undefined;
    this.campaignId = data.campaign_id as string | undefined;
    this.contactsPushed = data.contacts_pushed as number | undefined;
    this.skipped = data.skipped as SkippedContact[] | undefined;
  }
}

async function call<T>(clientId: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await authedFetch(`${BASE_URL}/api/callshift/${encodeURIComponent(clientId)}${path}`, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new CallshiftApiError(data.error || `Error ${res.status}`, data);
  return data as T;
}

export const fetchCallshiftStatus = (clientId: string) => call<CallshiftStatus>(clientId, '/status');

export const fetchCallshiftAgents = async (clientId: string) =>
  (await call<{ agents: CallshiftAgent[] }>(clientId, '/agents')).agents;

export const fetchCallshiftPhones = async (clientId: string) =>
  (await call<{ phones: CallshiftPhone[] }>(clientId, '/phones')).phones;

/** Cambia el agente que atiende las entrantes del número (tiene que ser un agente del cliente). */
export const setCallshiftPhoneAgent = (clientId: string, phoneId: string, agentId: string) =>
  call<{ phone_id: string; agent_id: string }>(clientId, `/phones/${encodeURIComponent(phoneId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ agent_id: agentId }),
  });

/**
 * Llamada de prueba desde un número: se hace como una campaña de un solo contacto
 * (queda en el historial como "Llamada de prueba"). Las variables viajan al agente.
 */
export const startCallshiftTestCall = (
  clientId: string,
  phoneId: string,
  body: { to_number: string; agent_id: string; variables?: Record<string, string> },
) =>
  call<{ campaign_id: string; status: string }>(clientId, `/phones/${encodeURIComponent(phoneId)}/test-call`, {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const fetchCallshiftCampaigns = async (clientId: string) =>
  (await call<{ campaigns: CallshiftCampaign[] }>(clientId, '/campaigns')).campaigns;

/** Resultados de una campaña según las llamadas registradas (call_logs con su campaign_id). */
export interface CallshiftCampaignResults {
  campaign_id: string;
  /** Llamadas registradas de la campaña. 0 si la cuenta no guarda a qué campaña pertenece cada llamada. */
  total: number;
  by_status: Record<string, number>; // efectiva / fallida
  end_reasons: { reason: string; count: number }[];
  avg_effective_duration_s: number | null;
  first_call_at: string | null;
  last_call_at: string | null;
}

export const fetchCallshiftCampaignResults = (clientId: string, campaignId: string) =>
  call<CallshiftCampaignResults>(clientId, `/campaigns/${encodeURIComponent(campaignId)}/results`);

export const launchCallshiftCampaign = (
  clientId: string,
  body: {
    name: string;
    agent_id: string;
    phone_id: string;
    start: boolean;
    scheduled_at?: number | null;
    contacts: CallshiftContactInput[];
  },
) => call<LaunchResult>(clientId, '/campaigns', { method: 'POST', body: JSON.stringify(body) });

export const setCallshiftCampaignActive = (clientId: string, campaignId: string, isActive: boolean) =>
  call<{ campaign_id: string; active: boolean; webhook?: CampaignWebhookCheck }>(clientId, `/campaigns/${encodeURIComponent(campaignId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: isActive }),
  });

export const deleteCallshiftCampaign = (clientId: string, campaignId: string) =>
  call<{ deleted: boolean; queued_calls_deleted: number | null; warnings: string[] }>(
    clientId,
    `/campaigns/${encodeURIComponent(campaignId)}`,
    { method: 'DELETE' },
  );
