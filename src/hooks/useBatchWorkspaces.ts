import { useCallback, useEffect, useRef, useState } from 'react';
import { BatchWorkspace, fetchBatchWorkspaces, syncBatchWorkspace } from '../services/api/batchCampaigns';

// Workspaces del servicio de campañas programadas. La lista es liviana (nombre +
// lo último importado); los números y agentes de un workspace se importan de Retell
// bajo demanda con `ensureSynced`, nunca todos de una salvo que se pida.
export interface UseBatchWorkspacesResult {
  workspaces: BatchWorkspace[];
  loading: boolean;
  error: string | null;
  syncing: boolean;
  ensureSynced: (workspaceId: string) => Promise<void>;
}

export function useBatchWorkspaces(clientId: string | null | undefined, enabled: boolean): UseBatchWorkspacesResult {
  const [workspaces, setWorkspaces] = useState<BatchWorkspace[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const [syncingCount, setSyncingCount] = useState(0);
  const inFlight = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!clientId || !enabled) {
      setWorkspaces([]);
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    fetchBatchWorkspaces(clientId)
      .then((ws) => { if (alive) { setWorkspaces(ws); setError(null); } })
      .catch((err) => { if (alive) setError(err instanceof Error ? err.message : 'Error al cargar los workspaces'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [clientId, enabled]);

  // Con guard anti-duplicado: si ya hay un sync en vuelo para ese workspace, no repite.
  const ensureSynced = useCallback(async (workspaceId: string) => {
    if (!clientId || inFlight.current.has(workspaceId)) return;
    inFlight.current.add(workspaceId);
    setSyncingCount((n) => n + 1);
    try {
      const updated = await syncBatchWorkspace(clientId, workspaceId);
      setWorkspaces((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al importar números y agentes del workspace');
    } finally {
      inFlight.current.delete(workspaceId);
      setSyncingCount((n) => n - 1);
    }
  }, [clientId]);

  return { workspaces, loading, error, syncing: syncingCount > 0, ensureSynced };
}
