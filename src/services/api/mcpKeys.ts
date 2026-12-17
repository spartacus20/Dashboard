import { BASE_URL, getClientId } from './config';
import { authedFetch } from './http';

// Keys del MCP: conectan un agente de IA (Claude) con la cuenta del cliente.
// Backend: /api/mcp-keys (requireClient). El cliente activo del selector se manda para
// que un usuario multi-cliente gestione las keys del cliente que está viendo; el backend
// lo valida contra la sesión.

const BASE = () => `${BASE_URL}/api/mcp-keys`;
const clienteActivo = () => getClientId() || undefined;

/** URL del servidor MCP que se pega en Claude. */
export const MCP_URL = `${BASE_URL}/mcp`;

export type McpScope = 'read' | 'campaigns:write' | 'leads:write' | 'dont_call:write';

export interface McpKey {
  id: string;
  name: string | null;
  role: 'client' | 'superadmin';
  client_id: string | null;
  scopes: McpScope[];
  key_hint: string;
  created_by: string;
  created_at: string;
  expires_at: string | null;
  revoked_at: string | null;
  last_used_at: string | null;
}

/** Respuesta de la creación: `key` es lo ÚNICO que no se puede volver a ver. */
export interface CreatedMcpKey extends McpKey {
  key: string;
}

async function parseError(response: Response, fallback: string): Promise<never> {
  const data = await response.json().catch(() => ({}));
  throw new Error(data?.error || fallback);
}

function withClient(path = ''): string {
  const url = new URL(`${BASE()}${path}`);
  const clientId = clienteActivo();
  if (clientId) url.searchParams.set('client_id', clientId);
  return url.toString();
}

export async function listMcpKeys(): Promise<McpKey[]> {
  const response = await authedFetch(withClient(), { cache: 'no-store' });
  if (!response.ok) await parseError(response, 'No se pudieron obtener las keys');
  const data = await response.json();
  return Array.isArray(data.keys) ? data.keys : [];
}

export async function createMcpKey(input: {
  name: string;
  scopes: McpScope[];
  expires_at: string | null;
}): Promise<CreatedMcpKey> {
  const response = await authedFetch(BASE(), {
    method: 'POST',
    body: JSON.stringify({ ...input, client_id: clienteActivo() }),
  });
  if (!response.ok) await parseError(response, 'No se pudo crear la key');
  return response.json();
}

export async function revokeMcpKey(id: string): Promise<void> {
  const response = await authedFetch(withClient(`/${encodeURIComponent(id)}`), { method: 'DELETE' });
  if (!response.ok) await parseError(response, 'No se pudo revocar la key');
}
