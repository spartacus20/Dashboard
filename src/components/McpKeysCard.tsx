import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Bot, ChevronDown, ChevronUp, HelpCircle, Plus, Trash2 } from "lucide-react";
import {
  CreatedMcpKey,
  McpKey,
  McpScope,
  createMcpKey,
  listMcpKeys,
  revokeMcpKey,
} from "../services/api/mcpKeys";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { SkeletonTableRows } from "./ui/skeleton";
import { CopyField, McpConnectGuide } from "./McpConnectGuide";

// Keys para conectar un agente de IA (Claude) con la cuenta, vía MCP.

const PERMISOS: { scope: McpScope; titulo: string; detalle: string; fijo?: boolean }[] = [
  {
    scope: "read",
    titulo: "Consultar",
    detalle: "Agentes, números, campañas, llamadas, métricas y validar listas de leads.",
    fijo: true,
  },
  { scope: "campaigns:write", titulo: "Gestionar campañas", detalle: "Lanzar, pausar, reanudar y borrar campañas." },
  { scope: "leads:write", titulo: "Cargar leads", detalle: "Sumar contactos a campañas existentes." },
  { scope: "dont_call:write", titulo: "Editar \"no llamar\"", detalle: "Agregar o quitar números de la lista." },
];

const VENCIMIENTOS: { label: string; dias: number | null }[] = [
  { label: "90 días", dias: 90 },
  { label: "1 año", dias: 365 },
  { label: "No vence", dias: null },
];

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

function estadoDe(key: McpKey): { texto: string; clase: string } {
  if (key.revoked_at) return { texto: "Revocada", clase: "bg-slate-100 text-slate-600" };
  if (key.expires_at && new Date(key.expires_at).getTime() <= Date.now()) {
    return { texto: "Vencida", clase: "bg-amber-100 text-amber-700" };
  }
  return { texto: "Activa", clase: "bg-emerald-100 text-emerald-700" };
}

const permisoCorto = (scope: McpScope) => PERMISOS.find((p) => p.scope === scope)?.titulo ?? scope;

export function McpKeysCard() {
  const [keys, setKeys] = useState<McpKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [nombre, setNombre] = useState("");
  const [scopes, setScopes] = useState<McpScope[]>(["read"]);
  const [dias, setDias] = useState<number | null>(365);

  // La key recién creada: se muestra UNA sola vez (el backend guarda solo su hash).
  const [nueva, setNueva] = useState<CreatedMcpKey | null>(null);
  // Paso a paso para conectar Claude: abierto de entrada si todavía no hay keys.
  const [showGuide, setShowGuide] = useState(false);
  const guideTouched = useRef(false); // si el usuario lo abrió/cerró, no se lo cambia solo

  const cargar = useCallback(async () => {
    setLoading(true);
    try {
      const list = await listMcpKeys();
      setKeys(list);
      if (!guideTouched.current) setShowGuide(list.length === 0);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error al cargar las keys");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const resetForm = () => {
    setShowForm(false);
    setNombre("");
    setScopes(["read"]);
    setDias(365);
  };

  const togglePermiso = (scope: McpScope) =>
    setScopes((prev) => (prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]));

  const handleCrear = async () => {
    if (!nombre.trim()) {
      toast.error("Poné un nombre para reconocer la key");
      return;
    }
    setCreating(true);
    try {
      const expires_at = dias ? new Date(Date.now() + dias * 24 * 60 * 60 * 1000).toISOString() : null;
      setNueva(await createMcpKey({ name: nombre.trim(), scopes, expires_at }));
      resetForm();
      await cargar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo crear la key");
    } finally {
      setCreating(false);
    }
  };

  const handleRevocar = async (key: McpKey) => {
    const ok = window.confirm(
      `¿Revocar "${key.name || key.key_hint}"?\n\nEl agente que la use va a perder el acceso de inmediato. Esta acción no se puede deshacer.`,
    );
    if (!ok) return;
    setRevoking(key.id);
    try {
      await revokeMcpKey(key.id);
      toast.success("Key revocada");
      await cargar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo revocar la key");
    } finally {
      setRevoking(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <Bot className="w-5 h-5 text-slate-400" />
              Agentes de IA
            </h2>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              Conectá Claude con tu cuenta para que consulte tus campañas, llamadas y métricas, valide listas de leads y,
              si le das permiso, lance y gestione campañas. Cada key solo accede a los datos de tu cuenta.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                guideTouched.current = true;
                setShowGuide((v) => !v);
              }}
              className="text-slate-700"
            >
              <HelpCircle className="w-4 h-4 mr-1" />
              ¿Cómo conecto Claude?
              {showGuide ? <ChevronUp className="w-4 h-4 ml-1" /> : <ChevronDown className="w-4 h-4 ml-1" />}
            </Button>
            {!showForm && (
              <Button onClick={() => setShowForm(true)} className="bg-[#05163b] hover:bg-[#0a2456] text-white">
                <Plus className="w-4 h-4 mr-1" />
                Nueva key
              </Button>
            )}
          </div>
        </div>

        {/* Paso a paso (sin key: con TU_KEY de ejemplo) */}
        {showGuide && !nueva && (
          <div className="mx-6 mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <h3 className="mb-3 text-sm font-semibold text-slate-900">Conectar Claude con tu cuenta</h3>
            <McpConnectGuide />
          </div>
        )}

        {/* Key recién creada + cómo conectarla */}
        {nueva && (
          <div className="mx-6 mt-6 rounded-lg border border-amber-300 bg-amber-50 p-4">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <p className="text-sm font-semibold text-amber-900">Copiá la key ahora: no vas a poder verla de nuevo</p>
                  <p className="text-xs text-amber-800 mt-1">
                    Por seguridad no la guardamos. Si la perdés, revocá esta y creá otra.
                  </p>
                </div>
                <CopyField value={nueva.key} label="Key" />

                <div className="rounded-md border border-amber-200 bg-white p-3">
                  <p className="mb-3 text-sm font-semibold text-slate-900">Ahora conectala en Claude</p>
                  <McpConnectGuide apiKey={nueva.key} />
                </div>

                <button onClick={() => setNueva(null)} className="text-xs font-medium text-amber-900 underline">
                  Ya la guardé, ocultar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Formulario */}
        {showForm && (
          <div className="mx-6 mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-5">
            <div className="space-y-2">
              <label htmlFor="mcp-key-name" className="text-sm font-medium text-slate-700">Nombre</label>
              <Input
                id="mcp-key-name"
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                maxLength={80}
                placeholder="Ej: Claude de Ana"
                className="bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-blue-500"
              />
              <p className="text-xs text-slate-500">Para reconocerla después en esta lista.</p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Qué puede hacer el agente</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {PERMISOS.map((p) => {
                  const activo = p.fijo || scopes.includes(p.scope);
                  return (
                    <label
                      key={p.scope}
                      className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
                        activo ? "border-blue-200 bg-blue-50" : "border-slate-200 bg-white hover:border-slate-300"
                      } ${p.fijo ? "cursor-default" : "cursor-pointer"}`}
                    >
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 accent-blue-600"
                        checked={activo}
                        disabled={p.fijo}
                        onChange={() => togglePermiso(p.scope)}
                      />
                      <span>
                        <span className="block text-sm font-medium text-slate-800">{p.titulo}</span>
                        <span className="block text-xs text-slate-500">{p.detalle}</span>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="text-xs text-slate-500">
                Antes de cualquier acción el agente te muestra un resumen (a quiénes llama, cuántos se descartan y por qué) y
                espera tu confirmación. Nada se ejecuta sin tu OK.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-slate-700">Vence</p>
              <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
                {VENCIMIENTOS.map((v) => (
                  <button
                    key={v.label}
                    type="button"
                    onClick={() => setDias(v.dias)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      dias === v.dias ? "bg-[#05163b] text-white" : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={resetForm} disabled={creating}>Cancelar</Button>
              <Button
                onClick={() => void handleCrear()}
                disabled={creating || !nombre.trim()}
                className="bg-[#05163b] hover:bg-[#0a2456] text-white"
              >
                {creating ? "Creando..." : "Crear key"}
              </Button>
            </div>
          </div>
        )}

        {/* Listado */}
        <div className="px-6 py-6">
          {!loading && keys.length === 0 ? (
            <div className="text-center py-8">
              <Bot className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm text-slate-500">Todavía no conectaste ningún agente.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-200">
                    <th className="pb-2 pr-4 font-medium">Nombre</th>
                    <th className="pb-2 pr-4 font-medium">Permisos</th>
                    <th className="pb-2 pr-4 font-medium">Estado</th>
                    <th className="pb-2 pr-4 font-medium">Creada</th>
                    <th className="pb-2 pr-4 font-medium">Vence</th>
                    <th className="pb-2 pr-4 font-medium">Último uso</th>
                    <th className="pb-2 font-medium sr-only">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100" aria-busy={loading}>
                  {loading ? (
                    <SkeletonTableRows rows={3} cols={7} cellClassName="py-3 pr-4" rowClassName="bg-white" />
                  ) : keys.map((key) => {
                    const estado = estadoDe(key);
                    return (
                      <tr key={key.id}>
                        <td className="py-3 pr-4">
                          <p className="font-medium text-slate-900">{key.name || "Sin nombre"}</p>
                          <p className="font-mono text-xs text-slate-400">{key.key_hint}</p>
                          <p className="text-xs text-slate-400">{key.created_by}</p>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex flex-wrap gap-1">
                            {key.scopes.map((s) => (
                              <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">
                                {permisoCorto(s)}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${estado.clase}`}>
                            {estado.texto}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-600">{formatDate(key.created_at)}</td>
                        <td className="py-3 pr-4 text-slate-600">{key.expires_at ? formatDate(key.expires_at) : "No vence"}</td>
                        <td className="py-3 pr-4 text-slate-600">{key.last_used_at ? formatDate(key.last_used_at) : "Nunca"}</td>
                        <td className="py-3 text-right">
                          {!key.revoked_at && (
                            <button
                              onClick={() => void handleRevocar(key)}
                              disabled={revoking === key.id}
                              title="Revocar key"
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {revoking === key.id ? "Revocando..." : "Revocar"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
