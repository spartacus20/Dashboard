import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Bot, Check, ChevronLeft, History, Loader2, Pencil, RefreshCw, Search, Undo2, X } from "lucide-react";
import { useCallsContext } from "../context/CallsContext";
import {
  AgentPhraseAgent,
  AgentPhraseChange,
  AgentPhraseDetail,
  AgentPhraseError,
  AgentPhraseField,
  applyAgentPhrase,
  fetchAgentPhrase,
  fetchAgentPhraseChanges,
  fetchAgentPhrases,
  renameAgent,
  revertAgentPhraseChange,
} from "../services/api/agentPhrases";
import { Skeleton, SkeletonTableRows } from "../components/ui/skeleton";

// Agentes (módulo "frases_agentes"): el cliente cambia lo primero que dice cada agente y el cambio
// se aplica en el agente (Retell o CallShift) desde la próxima llamada. Antes iba y venía un Excel.
// México (Retell): frase al humano + frase al preatendedor. Brasil (CallShift): una sola frase de
// apertura, porque esos agentes la dicen al atender sin saber quién atendió.

const PLACEHOLDER_RE = /\{\{\s*[^{}]+?\s*\}\}/g;
const placeholdersOf = (s: string | null) => [...new Set((s ?? "").match(PLACEHOLDER_RE) ?? [])];
const PLACEHOLDER_HELP: Record<string, string> = {
  "{{name}}": "el nombre del contacto",
  "{{contact.firstName}}": "el nombre del contacto",
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

const keyOf = (a: { provider: string; agent_id: string }) => `${a.provider}:${a.agent_id}`;

const btnOutline =
  "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 text-sm font-medium text-gray-700 transition-colors disabled:opacity-50";
const btnPrimary =
  "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2a5a] hover:bg-[#081f47] text-sm font-medium text-white transition-colors disabled:opacity-50";

function ErrorBox({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

// ── Editor de una frase ──────────────────────────────────────────────────────

function PhraseEditor({ field, saving, onSave }: {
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
  const help = vars.map((v) => PLACEHOLDER_HELP[v]).filter(Boolean)[0];

  return (
    <div className="rounded-xl border border-gray-200 shadow-sm overflow-hidden bg-white">
      <div className="bg-[#0a2a5a] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-white text-sm font-semibold">{field.label}</h3>
          {field.places > 0 && (
            <span className="text-[10px] bg-white/15 border border-white/20 text-blue-200 px-2 py-0.5 rounded-full">
              {field.places} {field.places === 1 ? "lugar" : "lugares"} en el agente
            </span>
          )}
          {dirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Sin guardar" />}
        </div>
        {field.last_changed_at && (
          <span className="text-[11px] text-blue-200">
            Cambiada el {dateTime(field.last_changed_at)}{field.last_changed_by ? ` por ${field.last_changed_by}` : ""}
          </span>
        )}
      </div>

      <div className="px-5 py-4">
        {field.value === null ? (
          <p className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            {field.problem || "No se encontró esta frase en el agente."}
          </p>
        ) : (
          <>
            <textarea
              aria-label={field.label}
              value={draft}
              onChange={(e) => { setDraft(e.target.value); setConfirming(false); }}
              rows={3}
              disabled={saving}
              className={`w-full resize-y rounded-lg border px-3 py-2 text-sm leading-relaxed text-gray-800 focus:outline-none focus:ring-1 ${
                dirty ? "bg-white border-blue-400 focus:ring-blue-400/30" : "bg-gray-50 border-gray-200 focus:border-blue-400 focus:ring-blue-400/30"
              }`}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-gray-500">
                {vars.map((v) => (
                  <code key={v} className="mr-1 rounded bg-gray-100 px-1 py-0.5 text-[11px] text-gray-600">{v}</code>
                ))}
                {help ? `= ${help}. ` : ""}
                {field.places > 1 ? "Se cambia en todos los lugares del agente donde aparece." : ""}
              </p>
              {dirty && !confirming && (
                <div className="flex gap-2">
                  <button className={btnOutline} onClick={() => setDraft(field.value ?? "")} disabled={saving}>Descartar</button>
                  <button className={btnPrimary} onClick={() => setConfirming(true)} disabled={saving || !clean || quotes}>
                    Guardar
                  </button>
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
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5">
                <span className="text-sm text-blue-900">¿Aplicar en el agente? Desde la próxima llamada va a decir esta frase.</span>
                <div className="flex gap-2">
                  <button className={btnOutline} onClick={() => setConfirming(false)} disabled={saving}>Cancelar</button>
                  <button
                    className={btnPrimary}
                    disabled={saving}
                    onClick={async () => { if (await onSave(clean)) setConfirming(false); }}
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Sí, aplicar
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── Nombre del agente ────────────────────────────────────────────────────────

const NAME_MAX = 50;

function NameEditor({ title, name, saving, onSave }: {
  /** Lo que se muestra (código del catálogo o nombre). */
  title: string;
  /** Nombre actual del agente; null mientras no se leyó (no se puede editar). */
  name: string | null;
  saving: boolean;
  onSave: (value: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name ?? "");
  useEffect(() => { setDraft(name ?? ""); }, [name]);

  const clean = draft.replace(/\s+/g, " ").trim();
  const problem = clean.length > NAME_MAX ? `Hasta ${NAME_MAX} caracteres.` : /[<>"]/.test(clean) ? "Sin comillas ni los signos < >." : "";
  const canSave = !!clean && !problem && clean !== name && !saving;
  const submit = async () => { if (canSave && await onSave(clean)) setEditing(false); };
  const cancel = () => { setDraft(name ?? ""); setEditing(false); };

  if (!editing) {
    return (
      <span className="inline-flex items-center gap-1">
        {title}
        {name !== null && (
          <button
            onClick={() => { setDraft(name); setEditing(true); }}
            className="p-1 rounded-md text-gray-400 hover:text-blue-700 hover:bg-blue-50 transition-colors"
            aria-label="Cambiar el nombre"
            title="Cambiar el nombre"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
        )}
      </span>
    );
  }
  return (
    <span className="block mt-1">
      <span className="flex flex-wrap items-center gap-2">
        <input
          autoFocus
          aria-label="Nombre del agente"
          value={draft}
          maxLength={NAME_MAX + 10}
          disabled={saving}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") submit(); if (e.key === "Escape") cancel(); }}
          className="w-72 rounded-lg border border-blue-400 bg-white px-3 py-1.5 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-blue-400/30"
        />
        <button className={btnOutline} onClick={cancel} disabled={saving}>Cancelar</button>
        <button className={btnPrimary} onClick={submit} disabled={!canSave}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
          Guardar
        </button>
      </span>
      <span className={`block mt-1 text-xs ${problem ? "text-red-600" : "text-gray-500"}`}>
        {problem || "Las llamadas nuevas salen con este nombre; las anteriores quedan con el de antes."}
      </span>
    </span>
  );
}

// ── Historial del agente ─────────────────────────────────────────────────────

function HistoryModal({ agentTitle, changes, loading, revertingId, onRevert, onClose }: {
  agentTitle: string;
  changes: AgentPhraseChange[];
  loading: boolean;
  revertingId: number | null;
  onRevert: (c: AgentPhraseChange) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Solo se puede deshacer el último cambio de cada frase (el backend también lo exige).
  const latest = useMemo(() => {
    const seen = new Set<string>();
    const ids = new Set<number>();
    for (const c of changes) {
      if (!seen.has(c.field)) { seen.add(c.field); ids.add(c.id); }
    }
    return ids;
  }, [changes]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div role="dialog" aria-label="Historial de cambios" className="w-full max-w-5xl max-h-[85vh] flex flex-col rounded-xl bg-white shadow-xl overflow-hidden">
      <div className="bg-[#0a2a5a] px-5 py-3.5 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-blue-200" />
          <h3 className="text-white text-sm font-semibold">Historial de cambios · {agentTitle}</h3>
        </div>
        <button onClick={onClose} className="text-white/60 hover:text-white" aria-label="Cerrar">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="overflow-auto">
        <table className="w-full min-w-[720px] text-sm border-collapse">
          <thead>
            <tr className="bg-[#0d3060] text-white text-xs uppercase tracking-wider">
              <th className="px-5 py-3 text-left font-semibold">Cuándo</th>
              <th className="px-5 py-3 text-left font-semibold">Cambio</th>
              <th className="px-5 py-3 text-left font-semibold">Antes → Después</th>
              <th className="px-5 py-3 text-left font-semibold">Quién</th>
              <th className="px-5 py-3 w-32" />
            </tr>
          </thead>
          <tbody>
            {loading && !changes.length ? (
              <SkeletonTableRows rows={3} cols={5} />
            ) : !changes.length ? (
              <tr><td colSpan={5} className="py-10 text-center text-sm text-gray-400">Todavía no hay cambios en este agente.</td></tr>
            ) : changes.map((c, idx) => (
              <tr key={c.id} className={`border-b border-gray-100 align-top ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}>
                <td className="whitespace-nowrap px-5 py-3 text-gray-600">{dateTime(c.changed_at)}</td>
                <td className="px-5 py-3 text-gray-700">
                  {c.field_label}
                  {c.reverts && <span className="ml-1 rounded bg-gray-100 px-1 text-[11px] text-gray-500">deshecho</span>}
                </td>
                <td className="px-5 py-3">
                  <p className="text-gray-400 line-through decoration-gray-300">{c.old_value}</p>
                  <p className="text-gray-800">{c.new_value}</p>
                </td>
                <td className="px-5 py-3 text-gray-600">{c.changed_by || "—"}</td>
                <td className="px-5 py-3 text-right whitespace-nowrap">
                  {latest.has(c.id) && (
                    <button
                      disabled={revertingId !== null}
                      onClick={() => onRevert(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-gray-600 hover:text-blue-700 text-xs font-medium transition-colors disabled:opacity-50"
                    >
                      {revertingId === c.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Undo2 className="w-3 h-3" />}
                      Deshacer
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}

// ── Página ───────────────────────────────────────────────────────────────────

export function FrasesAgentes() {
  const { clientId } = useCallsContext();

  // Lista
  const [agents, setAgents] = useState<AgentPhraseAgent[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Detalle
  const [selected, setSelected] = useState<AgentPhraseAgent | null>(null);
  const [detail, setDetail] = useState<AgentPhraseDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [savingField, setSavingField] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const [changes, setChanges] = useState<AgentPhraseChange[]>([]);
  const [loadingChanges, setLoadingChanges] = useState(false);
  const [revertingId, setRevertingId] = useState<number | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const loadList = useCallback(async () => {
    if (!clientId) return;
    setLoadingList(true);
    setListError(null);
    try {
      setAgents((await fetchAgentPhrases(clientId)).agents);
    } catch (e) {
      setListError(e instanceof Error ? e.message : "No se pudieron cargar los agentes.");
    } finally {
      setLoadingList(false);
    }
  }, [clientId]);

  useEffect(() => { loadList(); }, [loadList]);

  const loadDetail = useCallback(async (agent: AgentPhraseAgent) => {
    if (!clientId) return;
    setLoadingDetail(true);
    setDetailError(null);
    try {
      setDetail(await fetchAgentPhrase(clientId, agent));
    } catch (e) {
      setDetail(null);
      setDetailError(e instanceof Error ? e.message : "No se pudo leer el agente.");
    } finally {
      setLoadingDetail(false);
    }
  }, [clientId]);

  const loadChanges = useCallback(async (agent: AgentPhraseAgent) => {
    if (!clientId) return;
    setLoadingChanges(true);
    try {
      setChanges(await fetchAgentPhraseChanges(clientId, agent));
    } catch {
      /* el historial es secundario: el editor sigue andando */
    } finally {
      setLoadingChanges(false);
    }
  }, [clientId]);

  const openAgent = (agent: AgentPhraseAgent) => {
    setSelected(agent);
    setDetail(null);
    setChanges([]);
    loadDetail(agent);
    loadChanges(agent);
  };

  const backToList = () => {
    setShowHistory(false);
    setSelected(null);
    setDetail(null);
    setDetailError(null);
    setChanges([]);
  };

  // Actualiza una frase en pantalla sin volver a leer el agente.
  const setFieldValue = (field: string, value: string) => {
    const now = new Date().toISOString();
    setDetail((d) => d && ({
      ...d,
      fields: d.fields.map((f) => (f.field !== field ? f : { ...f, value, last_changed_at: now, last_changed_by: "vos" })),
    }));
    if (selected) {
      setAgents((prev) => prev.map((a) => (keyOf(a) !== keyOf(selected) ? a : { ...a, last_changed_at: now, last_changed_by: "vos" })));
    }
  };

  // Nombre nuevo en pantalla: el backend también pone el código del catálogo (el título) igual al nombre.
  const setName = (name: string) => {
    const renamed = <T extends { name: string; code: string }>(a: T): T => ({ ...a, name, code: a.code ? name : a.code });
    setDetail((d) => d && renamed(d));
    if (selected) {
      setSelected((s) => s && renamed(s));
      setAgents((prev) => prev.map((a) => (keyOf(a) !== keyOf(selected) ? a : renamed(a))));
    }
  };

  const rename = async (name: string): Promise<boolean> => {
    if (!clientId || !selected || !detail) return false;
    setSavingName(true);
    try {
      const r = await renameAgent(clientId, selected, { name, expected: detail.name });
      setName(r.value);
      toast.success(`Listo: el agente ahora se llama ${r.value}.`);
      if (r.report_fields_carried) toast.info("Los datos fijos del reporte pasaron al nombre nuevo.");
      if (r.warning) toast.warning(r.warning);
      loadChanges(selected);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo cambiar el nombre.");
      if (e instanceof AgentPhraseError && e.code === "stale") loadDetail(selected);
      return false;
    } finally {
      setSavingName(false);
    }
  };

  const save = async (field: AgentPhraseField, value: string): Promise<boolean> => {
    if (!clientId || !selected || field.value === null) return false;
    setSavingField(field.field);
    try {
      const r = await applyAgentPhrase(clientId, selected, { field: field.field, expected: field.value, value });
      setFieldValue(field.field, r.value);
      toast.success(`Listo: el agente ya dice la frase nueva (${r.places} ${r.places === 1 ? "lugar" : "lugares"}).`);
      if (r.warning) toast.warning(r.warning);
      loadChanges(selected);
      return true;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo aplicar el cambio.");
      if (e instanceof AgentPhraseError && e.code === "stale") loadDetail(selected);
      return false;
    } finally {
      setSavingField(null);
    }
  };

  const revert = async (c: AgentPhraseChange) => {
    if (!clientId || !selected) return;
    const isName = c.field === "name";
    if (!window.confirm(`¿Volver ${isName ? "al nombre anterior" : "a la frase anterior"}?\n\n"${c.old_value}"`)) return;
    setRevertingId(c.id);
    try {
      const r = await revertAgentPhraseChange(clientId, c.id);
      if (isName) setName(r.value); else setFieldValue(c.field, r.value);
      toast.success(isName ? "Listo: volvió el nombre anterior." : "Listo: volvió la frase anterior.");
      loadChanges(selected);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo deshacer.");
      if (e instanceof AgentPhraseError && e.code === "stale") loadDetail(selected);
    } finally {
      setRevertingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter((a) =>
      [a.name, a.code, a.label, a.country, a.product, a.cartera, a.kind]
        .some((v) => v && v.toLowerCase().includes(q)));
  }, [agents, search]);

  const title = (a: { name: string; code: string }) => a.code || a.name || "Sin nombre";
  const closeHistory = useCallback(() => setShowHistory(false), []);

  // ── Encabezado común ───────────────────────────────────────────────────────
  const header = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        {selected && (
          <button onClick={backToList} className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors" aria-label="Volver">
            <ChevronLeft className="w-4 h-4 text-gray-500" />
          </button>
        )}
        <div>
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-800">Agentes</h1>
          <div className="text-sm text-gray-500 mt-0.5">
            {selected
              ? <NameEditor title={title(selected)} name={detail?.name ?? null} saving={savingName} onSave={rename} />
              : "Selecciona un agente para editar lo que dice al empezar la llamada"}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {selected && (
          <button onClick={() => { setShowHistory(true); loadChanges(selected); }} className={btnOutline}>
            <History className="w-4 h-4" />
            Historial
            {changes.length > 0 && (
              <span className="ml-0.5 rounded-full bg-gray-100 px-1.5 text-[11px] font-semibold text-gray-600">{changes.length}</span>
            )}
          </button>
        )}
        <button
          onClick={() => (selected ? (loadDetail(selected), loadChanges(selected)) : loadList())}
          disabled={selected ? loadingDetail : loadingList}
          className={btnOutline}
        >
          {(selected ? loadingDetail : loadingList) ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          Recargar
        </button>
      </div>
    </div>
  );

  // ── Lista ──────────────────────────────────────────────────────────────────
  if (!selected) {
    return (
      <div className="p-8 space-y-5">
        {header}
        {listError ? (
          <ErrorBox><strong>Error:</strong> {listError}</ErrorBox>
        ) : (
          <div className="rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="bg-[#0a2a5a] px-5 py-3 flex items-center justify-between">
              <span className="text-white text-sm font-semibold">
                {loadingList ? <Skeleton className="inline-block h-4 w-20 align-middle bg-white/20" /> : `${agents.length} agente${agents.length !== 1 ? "s" : ""}`}
              </span>
              <div className="flex items-center gap-2 bg-white/10 border border-white/20 rounded-lg px-3 py-1.5">
                <Search className="w-3.5 h-3.5 text-white/60 shrink-0" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar agente…"
                  className="bg-transparent text-white placeholder-white/40 text-xs focus:outline-none w-44"
                />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="bg-[#0d3060] text-white text-xs uppercase tracking-wider">
                    <th className="px-5 py-3 text-left font-semibold">Nombre</th>
                    <th className="px-5 py-3 text-left font-semibold">País</th>
                    <th className="px-5 py-3 text-left font-semibold">Frases</th>
                    <th className="px-5 py-3 text-left font-semibold whitespace-nowrap">Último cambio</th>
                    <th className="px-5 py-3 text-center font-semibold w-32"></th>
                  </tr>
                </thead>
                <tbody>
                  {loadingList ? (
                    <SkeletonTableRows rows={6} cols={5} />
                  ) : filtered.length === 0 ? (
                    <tr><td colSpan={5} className="py-16 text-center text-gray-400">
                      <Bot className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">{agents.length === 0 ? "No se encontraron agentes" : "Sin resultados"}</p>
                    </td></tr>
                  ) : filtered.map((a, idx) => {
                    const extra = a.label || [a.product, a.kind, a.cartera].filter(Boolean).join(" · ");
                    return (
                      <tr
                        key={keyOf(a)}
                        onClick={() => openAgent(a)}
                        className={`border-b border-gray-100 cursor-pointer transition-colors hover:bg-blue-50 ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/50"}`}
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <div className="p-1.5 bg-blue-100 rounded-md shrink-0"><Bot className="w-3.5 h-3.5 text-blue-600" /></div>
                            <div className="min-w-0">
                              <div className="font-medium text-gray-900">{title(a)}</div>
                              {(extra || (a.code && a.name !== a.code)) && (
                                <div className="text-[11px] text-gray-400 mt-0.5 truncate">{extra || a.name}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-gray-600">{a.country || <span className="text-gray-300">—</span>}</td>
                        <td className="px-5 py-3.5 text-xs text-gray-500">{a.editable.join(" · ")}</td>
                        <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                          {a.last_changed_at ? dateTime(a.last_changed_at) : <span className="text-gray-300">—</span>}
                        </td>
                        <td className="px-5 py-3.5 text-center whitespace-nowrap">
                          <button
                            onClick={(e) => { e.stopPropagation(); openAgent(a); }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-blue-50 hover:border-blue-300 text-gray-600 hover:text-blue-700 text-xs font-medium transition-colors"
                          >
                            <Pencil className="w-3 h-3" />Editar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── Detalle ────────────────────────────────────────────────────────────────
  const info = detail ?? selected;
  const chips = [info.country, info.product, info.kind, info.cartera].filter(Boolean);
  return (
    <div className="p-8 space-y-5">
      {header}

      <div className="flex flex-wrap items-center gap-2">
        {chips.map((c) => (
          <span key={c} className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{c}</span>
        ))}
      </div>

      <p className="text-sm text-gray-500">
        Lo primero que dice el agente en la llamada. Al guardar, el cambio se aplica en el agente y vale desde la próxima
        llamada; queda en el historial y desde ahí se puede deshacer.
      </p>

      {loadingDetail && !detail && (
        <div className="grid gap-5 xl:grid-cols-2 items-start" aria-busy="true">
          {Array.from({ length: selected.provider === "callshift" ? 1 : 2 }, (_, i) => (
            <div key={i} className="rounded-xl border border-gray-200 shadow-sm overflow-hidden bg-white">
              <div className="bg-[#0a2a5a] px-5 py-3.5"><Skeleton className="h-4 w-48 bg-white/20" /></div>
              <div className="px-5 py-4 space-y-3">
                <Skeleton className="h-[84px] w-full rounded-lg" />
                <Skeleton className="h-3 w-2/5" />
              </div>
            </div>
          ))}
        </div>
      )}
      {detailError && !loadingDetail && <ErrorBox>{detailError}</ErrorBox>}
      {detail?.warning && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-700">{detail.warning}</div>
      )}

      {detail && (
        <div className="grid gap-5 xl:grid-cols-2 items-start">
          {detail.fields.map((f) => (
            <PhraseEditor
              key={f.field}
              field={f}
              saving={savingField === f.field}
              onSave={(value) => save(f, value)}
            />
          ))}
        </div>
      )}

      {showHistory && (
        <HistoryModal
          agentTitle={title(info)}
          changes={changes}
          loading={loadingChanges}
          revertingId={revertingId}
          onRevert={revert}
          onClose={closeHistory}
        />
      )}
    </div>
  );
}
