import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Plus } from 'lucide-react';
import { fetchFolders } from '../api';
import { getCachedFolderName, setCachedFolderName } from '../lib/folderNameCache';
import { useCallsContext } from '../context/CallsContext';
import { BatchCallingTab } from './campaign/BatchCallingTab';
import { canAccessBatchCampaigns, getMetadata } from '../lib/supabase';
import { Button } from '../components/ui/button';
import { hasRetellKey } from '../lib/constants';
import {
  CallshiftAgent, CallshiftPhone, fetchCallshiftAgents, fetchCallshiftPhones, fetchCallshiftStatus,
} from '../services/api/callshift';
import { useCredits } from '../hooks/useCredits';
import { useBatchWorkspaces } from '../hooks/useBatchWorkspaces';
import { CampaignCardsSkeleton, CampaignHistory } from './campaign/CampaignHistory';
import { Skeleton } from '../components/ui/skeleton';
import { NewCampaignPicker } from './campaign/NewCampaignPicker';
import { CallshiftNewCampaignModal } from './campaign/CallshiftNewCampaignModal';
import { CreateBatchCampaignModal } from './campaign/CreateBatchCampaignModal';
import type { AgentChoice, RetellRoute } from './campaign/unifiedCampaigns';

interface CampaignProps {
  onNavigate: (page: string) => void;
}

// Campañas: un solo historial (CallShift, campañas programadas y lotes de Retell) y un
// solo botón "Nueva campaña" que primero pide el agente, de cualquier proveedor, y
// después abre el formulario de siempre para ese proveedor.
export function Campaign({ onNavigate: _onNavigate }: CampaignProps) {
  const { apiKey, apiKeyTest, clientId } = useCallsContext();
  // Proveedores del cliente: Retell si tiene key, CallShift si tiene agentes asignados
  // (desde gestion_dashboard). Puede tener los dos.
  // metadata.campaign_retell = false oculta las campañas de Retell aunque el cliente
  // tenga key (la sigue usando en el resto del panel): solo lanza por CallShift.
  const hasRetell =
    (hasRetellKey(apiKey) || Boolean(apiKeyTest?.length)) && getMetadata()?.campaign_retell !== false;
  const [callshiftEnabled, setCallshiftEnabled] = useState(false);
  const [callshiftChecked, setCallshiftChecked] = useState(false);
  // Campañas programadas (servicio propio de lotes): solo clientes con el flag habilitado.
  const showBatchCampaigns = canAccessBatchCampaigns();
  // Créditos prepago: el refresco periódico mantiene al día "sin créditos" y las campañas
  // pausadas por saldo (al recargar se reanudan solas solo con la recarga automática activa).
  const creditsState = useCredits(clientId, { pollMs: 60_000 });
  const { credits } = creditsState;
  // Clientes con créditos no pueden usar el batch nativo de Retell (no se puede pausar al
  // quedarse sin saldo; el backend responde 403 native_batch_disabled).
  const nativeBatchBlocked = credits !== null;

  // Con un agente de Retell se lanza por campañas programadas si el cliente las tiene
  // habilitadas; si no, por lote nativo (salvo que los créditos lo impidan).
  const retellRoute: RetellRoute | null = !hasRetell
    ? null
    : showBatchCampaigns
      ? 'scheduled'
      : nativeBatchBlocked
        ? null
        : 'native';
  const retellBlockedReason =
    hasRetell && !retellRoute && !creditsState.loading
      ? 'Algunos de tus agentes no están habilitados para lanzar campañas. Contactá a soporte.'
      : null;

  const batchWorkspaces = useBatchWorkspaces(clientId, hasRetell && showBatchCampaigns);

  const [view, setView] = useState<'history' | 'native-create'>('history');
  const [nativeInitial, setNativeInitial] = useState<{ workspaceIndex: number; agentId: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [callshiftModalAgent, setCallshiftModalAgent] = useState<string | null>(null);
  const [scheduledModalAgent, setScheduledModalAgent] = useState<{ workspaceId: string; agentId: string } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const reloadHistory = () => setReloadNonce((n) => n + 1);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    setCallshiftChecked(false);
    fetchCallshiftStatus(clientId)
      .then((st) => { if (!cancelled) setCallshiftEnabled(st.enabled); })
      .catch(() => { if (!cancelled) setCallshiftEnabled(false); })
      .finally(() => { if (!cancelled) setCallshiftChecked(true); });
    return () => { cancelled = true; };
  }, [clientId]);

  // Agentes y números de CallShift: para el selector y el formulario de CallShift.
  const [callshiftOptions, setCallshiftOptions] = useState<{
    agents: CallshiftAgent[]; phones: CallshiftPhone[]; loading: boolean; error: string | null;
  }>({ agents: [], phones: [], loading: true, error: null });
  useEffect(() => {
    if (!clientId || !callshiftEnabled) return;
    let alive = true;
    setCallshiftOptions((p) => ({ ...p, loading: true, error: null }));
    Promise.all([fetchCallshiftAgents(clientId), fetchCallshiftPhones(clientId)])
      .then(([agents, phones]) => { if (alive) setCallshiftOptions({ agents, phones, loading: false, error: null }); })
      .catch((err) => {
        if (alive) setCallshiftOptions((p) => ({ ...p, loading: false, error: err instanceof Error ? err.message : 'No se pudieron cargar los agentes' }));
      });
    return () => { alive = false; };
  }, [clientId, callshiftEnabled]);

  // Nombre de cada workspace de Retell (carpeta de Retell), por API key.
  const [workspaceFoldersByApiKey, setWorkspaceFoldersByApiKey] = useState<Record<string, string>>({});

  // Cargar nombres de folders en paralelo, actualizando el estado de forma incremental
  useEffect(() => {
    if (!hasRetell) return;
    const apiKeysToUse = apiKeyTest && apiKeyTest.length > 0 ? apiKeyTest : apiKey ? [apiKey] : [];
    if (apiKeysToUse.length === 0) return;

    const baseClientId = (clientId || '').toLowerCase().replace(/[^a-z0-9]+/g, '');

    const resolveFolderName = (folders: { folderName: string }[]): string => {
      if (folders.length === 1) return folders[0].folderName;
      let best = folders[0];
      let bestScore = -1;
      for (const folder of folders) {
        const norm = folder.folderName.toLowerCase().replace(/[^a-z0-9]+/g, '');
        let score = 0;
        if (baseClientId && norm.includes(baseClientId)) {
          score = baseClientId.length;
        } else if (baseClientId) {
          const maxLen = Math.min(baseClientId.length, norm.length);
          while (score < maxLen && baseClientId[score] === norm[score]) score++;
        }
        if (score > bestScore) { bestScore = score; best = folder; }
      }
      return best.folderName;
    };

    // Cache first: si el nombre ya está en localStorage, aplicar inmediatamente.
    // Solo se llama a Retell si no hay cache o expiró (TTL 24h).
    apiKeysToUse.forEach(async (key) => {
      try {
        const cached = await getCachedFolderName(key);
        if (cached) {
          setWorkspaceFoldersByApiKey(prev => ({ ...prev, [key]: cached }));
          return;
        }
        const folders = await fetchFolders(clientId ?? '', apiKeysToUse.indexOf(key));
        if (!folders || folders.length === 0) return;
        const name = resolveFolderName(folders);
        await setCachedFolderName(key, name);
        setWorkspaceFoldersByApiKey(prev => ({ ...prev, [key]: name }));
      } catch {
        // silencioso
      }
    });
  }, [apiKey, apiKeyTest, clientId]);

  // Mapear cada API key a un nombre de workspace (folders primero, fallback genérico)
  const workspaceNameByApiKey = useMemo(() => {
    const mapping: Record<string, string> = {};
    const keys = (apiKeyTest && apiKeyTest.length > 0 ? apiKeyTest : apiKey ? [apiKey] : []) as string[];
    keys.forEach((key, index) => {
      mapping[key] = workspaceFoldersByApiKey[key] || `Workspace ${index + 1}`;
    });
    return mapping;
  }, [apiKey, apiKeyTest, workspaceFoldersByApiKey]);

  // Mapear índice de workspace a nombre (para usar con workspace_index del backend)
  const workspaceNameByIndex = useMemo(() => {
    const keys = (apiKeyTest && apiKeyTest.length > 0 ? apiKeyTest : apiKey ? [apiKey] : []) as string[];
    const mapping: Record<number, string> = {};
    keys.forEach((key, i) => {
      mapping[i] = workspaceFoldersByApiKey[key] || `Workspace ${i + 1}`;
    });
    return mapping;
  }, [apiKey, apiKeyTest, workspaceFoldersByApiKey]);

  // Lista de API keys a consultar (todas las cargadas por client_id)
  const apiKeysToFetch = useMemo(() => {
    if (!hasRetell) return [];
    if (apiKeyTest && apiKeyTest.length > 0) return apiKeyTest;
    if (apiKey) return [apiKey];
    return [];
  }, [apiKey, apiKeyTest, hasRetell]);

  const onPick = (choice: AgentChoice) => {
    setPickerOpen(false);
    if (choice.provider === 'callshift') {
      setCallshiftModalAgent(choice.agentId);
    } else if (choice.route === 'scheduled') {
      const ws = batchWorkspaces.workspaces.find((w) => w.id === choice.workspaceId);
      if (ws && !ws.numbers?.length) void batchWorkspaces.ensureSynced(ws.id);
      setScheduledModalAgent({ workspaceId: choice.workspaceId, agentId: choice.agentId });
    } else {
      setNativeInitial({ workspaceIndex: choice.workspaceIndex, agentId: choice.agentId });
      setView('native-create');
    }
  };

  const noCredits = credits?.blocked === true;
  const canLaunchSomething = callshiftEnabled || retellRoute !== null;
  const newCampaignButton = (
    <span title={noCredits ? 'Sin créditos: contactá a soporte para recargar.' : undefined}>
      <Button type="button" onClick={() => setPickerOpen(true)} disabled={noCredits || !canLaunchSomething}>
        <Plus className="w-4 h-4 mr-1" />
        Nueva campaña
      </Button>
    </span>
  );

  const configured = hasRetell || callshiftEnabled;

  return (
    <div className="p-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800 mb-2">Campaña</h2>
          <p className="text-slate-600">Historial de campañas y creación de nuevas desde CSV</p>
        </div>
        {view === 'native-create' && (
          <Button type="button" variant="outline" onClick={() => { setView('history'); reloadHistory(); }}>
            <ArrowLeft className="w-4 h-4 mr-1" />
            Volver a campañas
          </Button>
        )}
      </div>

      {credits && (credits.blocked || credits.paused_campaigns.length > 0) && (
        <div
          className={`mb-6 flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${
            credits.blocked ? 'border-red-300 bg-red-50 text-red-800' : 'border-orange-200 bg-orange-50 text-orange-800'
          }`}
        >
          <AlertCircle className={`h-4 w-4 mt-0.5 shrink-0 ${credits.blocked ? 'text-red-500' : 'text-orange-500'}`} />
          <span>
            {credits.blocked
              ? 'Sin créditos: no se pueden lanzar llamadas y las campañas en curso se pausaron. Recargá desde la sección Créditos.'
              : `Hay ${credits.paused_campaigns.length === 1 ? '1 campaña pausada' : `${credits.paused_campaigns.length} campañas pausadas`} por falta de créditos. Con la recarga automática activa se reanudan solas al volver a tener saldo; si no, reanudalas cuando quieras.`}
          </span>
        </div>
      )}

      {(!clientId || !configured) && !callshiftChecked ? (
        // Misma forma que el historial de campañas (encabezado, filtros y tarjetas).
        <div className="bg-white rounded-xl shadow-lg border border-slate-200">
          <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4 bg-gradient-to-r from-slate-50 to-blue-50">
            <Skeleton className="h-6 w-28" />
            <div className="flex gap-2">
              <Skeleton className="h-9 w-64 rounded-lg" />
              <Skeleton className="h-9 w-10 rounded-lg" />
              <Skeleton className="h-9 w-36 rounded-lg" />
            </div>
          </div>
          <div className="px-6 py-3 border-b border-slate-200 flex flex-wrap items-center gap-2">
            <Skeleton className="h-9 w-40 rounded-lg" />
            <Skeleton className="h-9 w-40 rounded-lg" />
            <Skeleton className="h-9 w-36 rounded-lg" />
          </div>
          <div className="p-6"><CampaignCardsSkeleton /></div>
        </div>
      ) : !clientId || !configured ? (
        <div className="bg-white rounded-xl shadow-lg border border-slate-200 p-10 text-center text-slate-500">
          Tu cuenta todavía no tiene las campañas configuradas. Contactá a soporte.
        </div>
      ) : view === 'native-create' && nativeInitial ? (
        <BatchCallingTab
          key={`${nativeInitial.workspaceIndex}:${nativeInitial.agentId}`}
          apiKeys={apiKeysToFetch}
          workspaceNameByApiKey={workspaceNameByApiKey}
          initialAgent={nativeInitial}
        />
      ) : (
        <CampaignHistory
          // Al cambiar de proveedor disponible (llega el estado de CallShift) se rearma la lista.
          key={`${callshiftEnabled}:${hasRetell}:${showBatchCampaigns}`}
          clientId={clientId}
          sources={{ callshift: callshiftEnabled, scheduled: hasRetell && showBatchCampaigns, retell: hasRetell }}
          workspaceNameByIndex={workspaceNameByIndex}
          batchWorkspaces={batchWorkspaces.workspaces}
          workspacesLoading={batchWorkspaces.loading}
          credits={creditsState}
          reloadNonce={reloadNonce}
          headerActions={newCampaignButton}
        />
      )}

      {pickerOpen && clientId && (
        <NewCampaignPicker
          clientId={clientId}
          callshift={callshiftEnabled ? callshiftOptions : null}
          retellRoute={retellRoute}
          retellBlockedReason={retellBlockedReason}
          nativeWorkspaceCount={apiKeysToFetch.length}
          workspaceNameByIndex={workspaceNameByIndex}
          batchWorkspaces={batchWorkspaces}
          onClose={() => setPickerOpen(false)}
          onPick={onPick}
        />
      )}

      {callshiftModalAgent && clientId && (
        <CallshiftNewCampaignModal
          clientId={clientId}
          agents={callshiftOptions.agents}
          phones={callshiftOptions.phones}
          initialAgentId={callshiftModalAgent}
          onClose={() => setCallshiftModalAgent(null)}
          onLaunched={reloadHistory}
        />
      )}

      {scheduledModalAgent && clientId && (
        <CreateBatchCampaignModal
          clientId={clientId}
          workspaces={batchWorkspaces.workspaces}
          syncing={batchWorkspaces.syncing}
          onSyncWorkspace={(id) => void batchWorkspaces.ensureSynced(id)}
          initialAgent={scheduledModalAgent}
          onClose={() => setScheduledModalAgent(null)}
          onCreated={() => {
            setScheduledModalAgent(null);
            reloadHistory();
          }}
        />
      )}
    </div>
  );
}
