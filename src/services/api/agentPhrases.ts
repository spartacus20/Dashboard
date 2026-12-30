import { BASE_URL } from './config';
import { authedFetch } from './http';

// Frases de los agentes (backend: /api/agent-phrases/:clientId). Las frases se leen del agente
// en vivo (Retell o CallShift) y, al guardar, el backend las reemplaza en el agente.

export type PhraseProvider = 'retell' | 'callshift';
export type PhraseField = 'human' | 'screener' | 'opening';
/** Lo que anota el historial: una frase o el nombre del agente. */
export type ChangeField = PhraseField | 'name';

export interface AgentPhraseField {
  field: PhraseField;
  label: string;
  /** null: no se encontró en el agente (no se puede editar). */
  value: string | null;
  /** En cuántos lugares del agente está (mensaje inicial + guion). */
  places: number;
  problem: string | null;
  last_changed_at: string | null;
  last_changed_by: string | null;
}

/** Un agente de la lista (sin las frases: se leen al abrirlo). */
export interface AgentPhraseAgent {
  provider: PhraseProvider;
  agent_id: string;
  /** Nombre en la plataforma. */
  name: string;
  code: string;
  label: string;
  country: string;
  cartera: string;
  product: string;
  kind: string;
  /** Qué frases se pueden cambiar en este tipo de agente. */
  editable: string[];
  last_changed_at: string | null;
  last_changed_by: string | null;
}

/** Un agente abierto, con sus frases leídas en vivo del proveedor. */
export interface AgentPhraseDetail {
  provider: PhraseProvider;
  agent_id: string;
  name: string;
  code: string;
  label: string;
  country: string;
  cartera: string;
  product: string;
  kind: string;
  warning: string | null;
  fields: AgentPhraseField[];
}

export interface AgentPhraseChange {
  id: number;
  provider: PhraseProvider;
  agent_id: string;
  agent_name: string;
  code: string | null;
  label: string | null;
  field: ChangeField;
  field_label: string;
  old_value: string;
  new_value: string;
  places: number;
  reverts: number | null;
  changed_by: string | null;
  changed_at: string;
}

export interface ApplyPhraseResult {
  field: ChangeField;
  label: string;
  old_value: string;
  value: string;
  places: number;
  change_id: number | null;
  warning: string | null;
}

/** Error del backend con su código (stale, unknown_variable, ...) y, si aplica, la frase actual. */
export class AgentPhraseError extends Error {
  constructor(message: string, public code: string | undefined, public status: number, public current?: string) {
    super(message);
  }
}

const base = (clientId: string) => `${BASE_URL}/api/agent-phrases/${encodeURIComponent(clientId)}`;

async function parse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const d = data as { error?: string; code?: string; current?: string };
    const message = res.status === 404 && !d.code
      ? 'El servidor todavía no tiene esta sección. Falta desplegar el backend.'
      : d.error || `Error ${res.status}`;
    throw new AgentPhraseError(message, d.code, res.status, d.current);
  }
  return data as T;
}

const agentPath = (clientId: string, agent: { provider: PhraseProvider; agent_id: string }) =>
  `${base(clientId)}/${agent.provider}/${encodeURIComponent(agent.agent_id)}`;

export async function fetchAgentPhrases(clientId: string): Promise<{ agents: AgentPhraseAgent[]; curated: boolean }> {
  const res = await authedFetch(base(clientId), { cache: 'no-store' });
  return parse(res);
}

export async function fetchAgentPhrase(
  clientId: string,
  agent: { provider: PhraseProvider; agent_id: string },
): Promise<AgentPhraseDetail> {
  const res = await authedFetch(agentPath(clientId, agent), { cache: 'no-store' });
  return parse(res);
}

export async function fetchAgentPhraseChanges(
  clientId: string,
  agent?: { provider: PhraseProvider; agent_id: string },
): Promise<AgentPhraseChange[]> {
  const q = agent ? `?provider=${agent.provider}&agent_id=${encodeURIComponent(agent.agent_id)}` : '';
  const res = await authedFetch(`${base(clientId)}/changes${q}`, { cache: 'no-store' });
  return (await parse<{ changes: AgentPhraseChange[] }>(res)).changes;
}

export async function applyAgentPhrase(
  clientId: string,
  agent: { provider: PhraseProvider; agent_id: string },
  body: { field: PhraseField; expected: string; value: string },
): Promise<ApplyPhraseResult> {
  const res = await authedFetch(agentPath(clientId, agent), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parse(res);
}

export interface RenameAgentResult {
  field: 'name';
  old_value: string;
  value: string;
  /** Si los datos fijos del reporte del nombre viejo se copiaron al nuevo. */
  report_fields_carried: boolean;
  change_id: number | null;
  warning: string | null;
}

/** Cambia el nombre del agente. expected = el nombre que se estaba viendo (si cambió, error "stale"). */
export async function renameAgent(
  clientId: string,
  agent: { provider: PhraseProvider; agent_id: string },
  body: { name: string; expected: string },
): Promise<RenameAgentResult> {
  const res = await authedFetch(`${agentPath(clientId, agent)}/name`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return parse(res);
}

export async function revertAgentPhraseChange(clientId: string, changeId: number): Promise<ApplyPhraseResult> {
  const res = await authedFetch(`${base(clientId)}/changes/${changeId}/revert`, { method: 'POST' });
  return parse(res);
}
