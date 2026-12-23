import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, History, Loader2, MessageSquareQuote, RefreshCw, Undo2 } from "lucide-react";
import { useCallsContext } from "../context/CallsContext";
import { Button } from "../components/ui/button";
import {
  AgentPhraseAgent,
  AgentPhraseChange,
  AgentPhraseError,
  AgentPhraseField,
  applyAgentPhrase,
  fetchAgentPhraseChanges,
  fetchAgentPhrases,
  revertAgentPhraseChange,
} from "../services/api/agentPhrases";

// Frases de los agentes: el cliente cambia lo primero que dice cada agente y el cambio se
// aplica en el agente (Retell o CallShift) desde la próxima llamada. Antes iba y venía un Excel.
// México (Retell): frase al humano + frase al preatendedor. Brasil (CallShift): una sola frase de
// apertura, porque esos agentes la dicen al atender sin saber quién atendió.

const PLACEHOLDER_RE = /\{\{\s*[^{}]+?\s*\}\}/g;
const placeholdersOf = (s: string | null) => [...new Set((s ?? "").match(PLACEHOLDER_RE) ?? [])];
const PLACEHOLDER_HELP: Record<string, string> = {
  "{{name}}": "el nombre del contacto",
  "{{contact.firstName}}": "el nombre del contacto",
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const keyOf = (a: { provider: string; agent_id: string }, field?: string) => `${a.provider}:${a.agent_id}${field ? `:${field}` : ""}`;

function PhraseEditor({
  agent,
  field,
  saving,
  onSave,
}: {
  agent: AgentPhraseAgent;
  field: AgentPhraseField;
  saving: boolean;
  onSave: (value: string) => Promise<boolean>;
}) {
  const [draft, setDraft] = useState(field.value ?? "");
  const [confirming, setConfirming] = useState(false);
  // Si llega otra frase del servidor (después de guardar o recargar), se muestra esa.
  useEffect(() => { setDraft(field.value ?? ""); setConfirming(false); }, [field.value]);

  const clean = draft.replace(/\s+/g, " ").trim();
  const dirty = field.value !== null && clean !== field.value;
  const vars = placeholdersOf(field.value);
  const missingVars = vars.filter((v) => !clean.includes(v));
  const quotes = clean.includes('"');

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-slate-700">{field.label}</span>
        {field.last_changed_at && (
          <span className="text-xs text-slate-400">
            Cambiada el {dateTime(field.last_changed_at)}{field.last_changed_by ? ` por ${field.last_changed_by}` : ""}
          </span>
        )}
      </div>
      {field.value === null ? (
        <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {field.problem || "No se encontró esta frase en el agente."}
        </p>
      ) : (
        <>
          <textarea
            aria-label={`${field.label} de ${agent.code || agent.name}`}
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setConfirming(false); }}
            rows={3}
            disabled={saving}
            className={`w-full resize-y rounded-lg border bg-white px-3 py-2 text-sm leading-relaxed text-slate-800 focus:outline-none focus:ring-2 ${
              dirty ? "border-blue-400 focus:ring-blue-100" : "border-slate-300 focus:ring-blue-100"
            }`}
          />
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {vars.length > 0 && (
                <>
                  {vars.map((v) => (
                    <code key={v} className="mr-1 rounded bg-slate-100 px-1 py-0.5 text-[11px] text-slate-600">{v}</code>
                  ))}
                  {vars.map((v) => PLACEHOLDER_HELP[v]).filter(Boolean)[0] ? `= ${vars.map((v) => PLACEHOLDER_HELP[v]).filter(Boolean)[0]}. ` : ""}
                </>
              )}
              {field.places > 1 ? `Está en ${field.places} lugares del agente: se cambia en todos.` : ""}
            </p>
            {dirty && !confirming && (
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setDraft(field.value ?? "")} disabled={saving}>Descartar</Button>
                <Button size="sm" onClick={() => setConfirming(true)} disabled={saving || !clean || quotes}>Guardar</Button>
              </div>
            )}
          </div>
          {dirty && quotes && <p className="mt-1 text-xs text-red-600">Sin comillas dobles ("): rompen el guion. Usá comillas simples o « ».</p>}
          {dirty && missingVars.length > 0 && (
            <p className="mt-1 text-xs text-amber-700">
              Ojo: la frase nueva no tiene {missingVars.join(", ")}; el agente ya no va a decir el nombre ahí.
            </p>
          )}
          {dirty && confirming && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2">
              <span className="text-sm text-blue-900">¿Aplicar en el agente? Desde la próxima llamada va a decir esta frase.</span>
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={saving}>Cancelar</Button>
                <Button
                  size="sm"
                  disabled={saving}
                  onClick={async () => { if (await onSave(clean)) setConfirming(false); }}
                >
                  {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Check className="mr-1 h-4 w-4" />}
                  Sí, aplicar
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function AgentCard({ agent, savingKey, onSave }: {
  agent: AgentPhraseAgent;
  savingKey: string | null;
  onSave: (agent: AgentPhraseAgent, field: AgentPhraseField, value: string) => Promise<boolean>;
}) {
  const chips = [agent.product, agent.kind, agent.cartera].filter(Boolean);
  const title = agent.code || agent.name;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-semibold text-slate-900">
            {title}
            {agent.label && <span className="ml-2 font-normal text-slate-600">{agent.label}</span>}
          </p>
          {agent.name && agent.name !== title && (
            <p className="text-xs text-slate-400">En la plataforma: {agent.name}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {chips.map((c) => (
            <span key={c} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{c}</span>
          ))}
        </div>
      </div>
      {agent.error ? (
        <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {agent.error}
        </p>
      ) : (
        <div className="space-y-5">
          {agent.warning && <p className="text-xs text-amber-700">{agent.warning}</p>}
          {agent.fields.map((f) => (
            <PhraseEditor
              key={f.field}
              agent={agent}
              field={f}
              saving={savingKey === keyOf(agent, f.field)}
              onSave={(value) => onSave(agent, f, value)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ChangesHistory({ changes, loading, revertingId, onRevert }: {
  changes: AgentPhraseChange[];
  loading: boolean;
  revertingId: number | null;
  onRevert: (c: AgentPhraseChange) => void;
}) {
  // Solo se puede deshacer el último cambio de cada frase (el backend también lo exige).
  const latest = useMemo(() => {
    const seen = new Set<string>();
    const ids = new Set<number>();
    for (const c of changes) {
      const k = keyOf(c, c.field);
      if (!seen.has(k)) { seen.add(k); ids.add(c.id); }
    }
    return ids;
  }, [changes]);

  if (loading && !changes.length) return <p className="text-sm text-slate-500">Cargando el historial…</p>;
  if (!changes.length) return <p className="text-sm text-slate-500">Todavía no se cambió ninguna frase desde acá.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="text-xs text-slate-500">
          <tr className="border-b border-slate-200">
            <th className="py-2 pr-3 font-medium">Cuándo</th>
            <th className="py-2 pr-3 font-medium">Agente</th>
            <th className="py-2 pr-3 font-medium">Frase</th>
            <th className="py-2 pr-3 font-medium">Antes → Después</th>
            <th className="py-2 pr-3 font-medium">Quién</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody>
          {changes.map((c) => (
            <tr key={c.id} className="border-b border-slate-100 align-top">
              <td className="whitespace-nowrap py-2 pr-3 text-slate-600">{dateTime(c.changed_at)}</td>
              <td className="whitespace-nowrap py-2 pr-3 text-slate-800">{c.code || c.agent_name}</td>
              <td className="py-2 pr-3 text-slate-600">
                {c.field_label}
                {c.reverts && <span className="ml-1 rounded bg-slate-100 px-1 text-[11px] text-slate-500">deshecho</span>}
              </td>
              <td className="py-2 pr-3">
                <p className="text-slate-400 line-through decoration-slate-300">{c.old_value}</p>
                <p className="text-slate-800">{c.new_value}</p>
              </td>
              <td className="py-2 pr-3 text-slate-600">{c.changed_by || "—"}</td>
              <td className="py-2 text-right">
                {latest.has(c.id) && (
                  <Button size="sm" variant="ghost" disabled={revertingId !== null} onClick={() => onRevert(c)}>
                    {revertingId === c.id ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Undo2 className="mr-1 h-4 w-4" />}
                    Deshacer
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function FrasesAgentes() {
  const { clientId } = useCallsContext();
  const [agents, setAgents] = useState<AgentPhraseAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [changes, setChanges] = useState<AgentPhraseChange[]>([]);
  const [changesLoading, setChangesLoading] = useState(false);
  const [revertingId, setRevertingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!clientId) return;
    setLoading(true);
    setError(null);
    try {
      const r = await fetchAgentPhrases(clientId);
      setAgents(r.agents);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron cargar las frases.");
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  const loadChanges = useCallback(async () => {
    if (!clientId) return;
    setChangesLoading(true);
    try {
      setChanges(await fetchAgentPhraseChanges(clientId));
    } catch {
      /* el historial es secundario: la sección sigue andando */
    } finally {
      setChangesLoading(false);
    }
  }, [clientId]);

  useEffect(() => { load(); loadChanges(); }, [load, loadChanges]);

  // Actualiza una frase en pantalla sin volver a leer todos los agentes.
  const setFieldValue = (agent: { provider: string; agent_id: string }, field: string, value: string, places?: number) => {
    setAgents((prev) => prev.map((a) => (keyOf(a) !== keyOf(agent) ? a : {
      ...a,
      fields: a.fields.map((f) => (f.field !== field ? f : {
        ...f, value, places: places ?? f.places, last_changed_at: new Date().toISOString(), last_changed_by: "vos",
      })),
    })));
  };

  const save = async (agent: AgentPhraseAgent, field: AgentPhraseField, value: string): Promise<boolean> => {
    if (!clientId || field.value === null) return false;
    setSavingKey(keyOf(agent, field.field));
    try {
      const r = await applyAgentPhrase(clientId, agent, { field: field.field, expected: field.value, value });
      setFieldValue(agent, field.field, r.value, field.places);
      toast.success(`Listo: ${agent.code || agent.name} ya dice la frase nueva (${r.places} ${r.places === 1 ? "lugar" : "lugares"}).`);
      if (r.warning) toast.warning(r.warning);
      loadChanges();
      return true;
    } catch (e) {
      if (e instanceof AgentPhraseError && e.code === "stale") {
        toast.error(e.message);
        load();
      } else {
        toast.error(e instanceof Error ? e.message : "No se pudo aplicar el cambio.");
      }
      return false;
    } finally {
      setSavingKey(null);
    }
  };

  const revert = async (c: AgentPhraseChange) => {
    if (!clientId) return;
    if (!window.confirm(`¿Volver a la frase anterior en ${c.code || c.agent_name}?\n\n"${c.old_value}"`)) return;
    setRevertingId(c.id);
    try {
      const r = await revertAgentPhraseChange(clientId, c.id);
      setFieldValue(c, c.field, r.value);
      toast.success("Listo: volvió la frase anterior.");
      loadChanges();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo deshacer.");
      if (e instanceof AgentPhraseError && e.code === "stale") load();
    } finally {
      setRevertingId(null);
    }
  };

  // Agrupados por país, en el orden en que los cargó el admin.
  const groups = useMemo(() => {
    const map = new Map<string, AgentPhraseAgent[]>();
    for (const a of agents) {
      const k = a.country || "Otros";
      map.set(k, [...(map.get(k) ?? []), a]);
    }
    return [...map.entries()];
  }, [agents]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold text-slate-900">
            <MessageSquareQuote className="h-6 w-6 text-blue-600" />
            Frases de los agentes
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-slate-500">
            Lo primero que dice cada agente en la llamada. Al guardar, el cambio se aplica en el agente y vale desde la próxima llamada; queda en el historial y se puede deshacer.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => { load(); loadChanges(); }} disabled={loading}>
          <RefreshCw className={`mr-1 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Recargar
        </Button>
      </div>

      {error && (
        <p className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      {loading && !agents.length && !error && (
        <p className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Leyendo las frases de cada agente…
        </p>
      )}

      {!loading && !error && !agents.length && (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Todavía no hay agentes en esta sección. Pedinos que sumemos los que quieras editar.
        </p>
      )}

      {groups.map(([country, list]) => (
        <section key={country} className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{country}</h2>
          {list.map((a) => (
            <AgentCard key={keyOf(a)} agent={a} savingKey={savingKey} onSave={save} />
          ))}
        </section>
      ))}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-slate-900">
          <History className="h-5 w-5 text-slate-500" />
          Historial de cambios
        </h2>
        <ChangesHistory changes={changes} loading={changesLoading} revertingId={revertingId} onRevert={revert} />
      </section>
    </div>
  );
}
