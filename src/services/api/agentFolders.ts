import { BASE_URL } from './config';
import { authedFetch } from './http';

// Carpetas de agentes del cliente (backend: GET /api/agent-folders/:clientId).
// Las arma un admin en el backoffice; acá solo se leen para agrupar los agentes
// al elegir el de una campaña nueva. Sin carpetas, la lista es plana como antes.

export interface AgentFolderInfo {
  id: string;
  name: string;
  position: number;
}

export interface AgentFoldersInfo {
  folders: AgentFolderInfo[];
  /** agent_id → folder_id */
  assignments: Record<string, string>;
}

export async function fetchAgentFolders(clientId: string): Promise<AgentFoldersInfo> {
  const res = await authedFetch(`${BASE_URL}/api/agent-folders/${encodeURIComponent(clientId)}`, {
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string })?.error || `Error ${res.status}`);
  return {
    folders: Array.isArray(data.folders) ? data.folders : [],
    assignments: data.assignments && typeof data.assignments === 'object' ? data.assignments : {},
  };
}
