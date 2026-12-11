import { useEffect, useState, type ReactNode } from 'react';
import { Loader2, Phone, Plus, X } from 'lucide-react';
import {
  fetchCallshiftAgents,
  setCallshiftPhoneAgent,
  startCallshiftTestCall,
  type CallshiftAgent,
  type CallshiftPhone,
} from '../../services/api/callshift';

// Editar y Llamar para los números que no son de Retell (los mismos que se usan en
// "Nueva campaña"). Al cliente no se le nombra el proveedor.
//   - Editar: cambia el agente que atiende las llamadas entrantes del número.
//   - Llamar: llamada de prueba; por detrás es una campaña de un solo contacto, así
//     que queda en el historial de campañas como "Llamada de prueba".

function useClientAgents(clientId: string) {
  const [agents, setAgents] = useState<CallshiftAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchCallshiftAgents(clientId)
      .then((list) => { if (alive) setAgents(list); })
      .catch((err) => { if (alive) setError(err instanceof Error ? err.message : 'No se pudieron cargar los agentes'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [clientId]);
  return { agents, loading, error };
}

function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center border-b border-slate-200 p-4 bg-gradient-to-r from-slate-50 to-blue-50">
          <h3 className="text-lg font-medium text-slate-800">{title}</h3>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500 hover:text-slate-700" />
          </button>
        </div>
        <div className="p-5 space-y-5 bg-white">{children}</div>
      </div>
    </div>
  );
}

function FromNumber({ phone }: { phone: CallshiftPhone }) {
  return (
    <div>
      <p className="text-slate-600 mb-1">Número:</p>
      <div className="flex items-center bg-slate-50 p-3 rounded-lg border border-slate-200">
        <Phone className="w-5 h-5 text-blue-600 mr-2" />
        <span className="text-slate-800">{phone.phone_number}</span>
      </div>
    </div>
  );
}

function AgentSelect({ label, value, onChange, agents, loading, error }: {
  label: string;
  value: string;
  onChange: (id: string) => void;
  agents: CallshiftAgent[];
  loading: boolean;
  error: string | null;
}) {
  return (
    <div>
      <label className="block text-slate-600 mb-1">{label}</label>
      {loading ? (
        <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200 text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-blue-600" /> Cargando agentes...
        </div>
      ) : error ? (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
      ) : (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full p-3 rounded-lg bg-white border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="" disabled>Seleccionar agente</option>
          {agents.map((a) => (
            <option key={a.agent_id} value={a.agent_id}>{a.name || a.agent_id}</option>
          ))}
        </select>
      )}
    </div>
  );
}

export function CallshiftEditPhoneModal({ clientId, phone, onClose, onSaved }: {
  clientId: string;
  phone: CallshiftPhone;
  onClose: () => void;
  onSaved: (agent: { agent_id: string; agent_name: string | null }) => void;
}) {
  const { agents, loading, error: agentsError } = useClientAgents(clientId);
  const [agentId, setAgentId] = useState(phone.agent_id);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      await setCallshiftPhoneAgent(clientId, phone.phone_id, agentId);
      onSaved({ agent_id: agentId, agent_name: agents.find((a) => a.agent_id === agentId)?.name ?? null });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el cambio');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell title="Editar número" onClose={onClose}>
      <FromNumber phone={phone} />
      <AgentSelect
        label="Agente que atiende las llamadas entrantes"
        value={agentId}
        onChange={setAgentId}
        agents={agents}
        loading={loading}
        error={agentsError}
      />
      <p className="text-xs text-slate-500">
        Solo cambia quién atiende cuando llaman a este número. Las campañas usan el agente que elijas al crearlas.
      </p>
      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50">
          Cancelar
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving || loading || !agentId || agentId === phone.agent_id}
          className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {saving && <Loader2 className="w-4 h-4 animate-spin" />}
          Guardar
        </button>
      </div>
    </ModalShell>
  );
}

export function CallshiftTestCallModal({ clientId, phone, onClose }: {
  clientId: string;
  phone: CallshiftPhone;
  onClose: () => void;
}) {
  const { agents, loading, error: agentsError } = useClientAgents(clientId);
  const [toNumber, setToNumber] = useState('');
  const [agentId, setAgentId] = useState(phone.agent_id);
  const [variables, setVariables] = useState<{ key: string; value: string }[]>([{ key: '', value: '' }]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const setVar = (i: number, field: 'key' | 'value', v: string) =>
    setVariables((prev) => prev.map((row, idx) => (idx === i ? { ...row, [field]: v } : row)));

  const send = async () => {
    setSending(true);
    setError(null);
    setSuccess(null);
    const vars = Object.fromEntries(
      variables.filter((v) => v.key.trim()).map((v) => [v.key.trim(), v.value]),
    );
    try {
      await startCallshiftTestCall(clientId, phone.phone_id, {
        to_number: toNumber.trim(),
        agent_id: agentId,
        ...(Object.keys(vars).length ? { variables: vars } : {}),
      });
      setSuccess('Llamada iniciada. Va a sonar en unos segundos y queda en el historial de campañas como "Llamada de prueba".');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar la llamada');
    } finally {
      setSending(false);
    }
  };

  return (
    <ModalShell title="Realizar llamada" onClose={onClose}>
      <FromNumber phone={phone} />
      <div>
        <label className="block text-slate-600 mb-1">Número de destino *</label>
        <input
          type="text"
          value={toNumber}
          onChange={(e) => setToNumber(e.target.value)}
          placeholder="+5491112345678"
          className="w-full p-3 rounded-lg bg-white border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <p className="mt-1 text-xs text-slate-500">Con código de país, por ejemplo +54 9 11 1234-5678.</p>
      </div>
      <AgentSelect
        label="Agente para la llamada *"
        value={agentId}
        onChange={setAgentId}
        agents={agents}
        loading={loading}
        error={agentsError}
      />
      <div>
        <div className="flex justify-between items-center mb-1">
          <label className="text-slate-600">Variables (opcional)</label>
          <button
            type="button"
            onClick={() => setVariables((prev) => [...prev, { key: '', value: '' }])}
            className="text-blue-600 hover:text-blue-700 flex items-center text-sm"
          >
            <Plus className="w-4 h-4 mr-1" /> Añadir variable
          </button>
        </div>
        {variables.map((v, i) => (
          <div key={i} className="flex items-center gap-2 mb-2">
            <input
              type="text"
              value={v.key}
              onChange={(e) => setVar(i, 'key', e.target.value)}
              placeholder="Nombre (ej. monto_disponible)"
              className="flex-1 min-w-0 p-2 rounded-lg bg-white border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <input
              type="text"
              value={v.value}
              onChange={(e) => setVar(i, 'value', e.target.value)}
              placeholder="Valor"
              className="flex-1 min-w-0 p-2 rounded-lg bg-white border border-slate-300 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {i > 0 && (
              <button
                type="button"
                onClick={() => setVariables((prev) => prev.filter((_, idx) => idx !== i))}
                className="p-1 hover:bg-slate-200 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-slate-500 hover:text-slate-700" />
              </button>
            )}
          </div>
        ))}
      </div>
      {error && <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>}
      {success && <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">{success}</div>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50">
          {success ? 'Cerrar' : 'Cancelar'}
        </button>
        {!success && (
          <button
            type="button"
            onClick={send}
            disabled={sending || loading || !toNumber.trim() || !agentId}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Phone className="w-4 h-4" />}
            Llamar
          </button>
        )}
      </div>
    </ModalShell>
  );
}
