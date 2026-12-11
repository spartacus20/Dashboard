import { useState } from "react";
import { toast } from "sonner";
import { Check, Copy, Lightbulb, ShieldAlert } from "lucide-react";
import { MCP_URL } from "../services/api/mcpKeys";
import { Button } from "./ui/button";

// Paso a paso para conectar Claude con la cuenta (MCP). Se usa en Configuración →
// Agentes de IA: siempre a mano con el botón "¿Cómo conecto Claude?" y, recién
// creada una key, con esa key ya puesta en cada paso.

const KEY_PLACEHOLDER = "TU_KEY";

// multiline: bloque preformateado (JSON). wrap: una línea larga que hace salto (comandos).
export function CopyField({ value, label, multiline = false, wrap = false }: { value: string; label: string; multiline?: boolean; wrap?: boolean }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiado(true);
      toast.success(`${label} copiado`);
      window.setTimeout(() => setCopiado(false), 2000);
    } catch {
      toast.error("No se pudo copiar. Seleccionalo y copialo a mano.");
    }
  };
  return (
    <div className={`flex gap-2 ${multiline || wrap ? "items-start" : "items-center"}`}>
      {multiline ? (
        <pre className="flex-1 min-w-0 overflow-x-auto rounded border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-800">
          {value}
        </pre>
      ) : (
        <code className={`flex-1 min-w-0 ${wrap ? "whitespace-pre-wrap break-all" : "truncate"} rounded border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-800`}>
          {value}
        </code>
      )}
      <Button type="button" variant="outline" onClick={() => void copiar()} className="shrink-0" title={`Copiar ${label}`}>
        {copiado ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
      </Button>
    </div>
  );
}

type Destino = "web" | "desktop" | "code";

const DESTINOS: { id: Destino; label: string; hint: string }[] = [
  { id: "web", label: "Claude web o app", hint: "claude.ai, app de escritorio o celular" },
  { id: "desktop", label: "Claude Desktop", hint: "con archivo de configuración" },
  { id: "code", label: "Claude Code", hint: "en la terminal" },
];

function Paso({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#05163b] text-xs font-semibold text-white">
        {n}
      </span>
      <div className="min-w-0 flex-1 space-y-2 pt-0.5 text-sm text-slate-700">{children}</div>
    </li>
  );
}

const Menu = ({ children }: { children: React.ReactNode }) => (
  <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-800">{children}</span>
);

export function McpConnectGuide({ apiKey }: { apiKey?: string }) {
  const [destino, setDestino] = useState<Destino>("web");
  const key = apiKey || KEY_PLACEHOLDER;
  const conKey = Boolean(apiKey);

  const desktopConfig = JSON.stringify(
    {
      mcpServers: {
        umindsai: {
          command: "npx",
          args: ["-y", "mcp-remote", MCP_URL, "--header", "Authorization:${UMINDSAI_AUTH}"],
          env: { UMINDSAI_AUTH: `Bearer ${key}` },
        },
      },
    },
    null,
    2,
  );

  return (
    <div className="space-y-4">
      {/* Dónde usás Claude */}
      <div className="grid gap-2 sm:grid-cols-3">
        {DESTINOS.map((d) => (
          <button
            key={d.id}
            type="button"
            onClick={() => setDestino(d.id)}
            className={`rounded-lg border px-3 py-2 text-left transition-colors ${
              destino === d.id ? "border-[#05163b] bg-[#05163b] text-white" : "border-slate-200 bg-white hover:border-slate-300"
            }`}
          >
            <span className="block text-sm font-semibold">{d.label}</span>
            <span className={`block text-xs ${destino === d.id ? "text-slate-200" : "text-slate-500"}`}>{d.hint}</span>
          </button>
        ))}
      </div>

      {!conKey && (
        <p className="text-xs text-slate-500">
          Primero creá una key con <strong>Nueva key</strong> y copiala: en los pasos de abajo va donde dice{" "}
          <code className="font-mono">{KEY_PLACEHOLDER}</code>.
        </p>
      )}

      {destino === "web" && (
        <ol className="space-y-4">
          <Paso n={1}>
            En Claude, entrá a <Menu>Personalizar</Menu> → <Menu>Conectores</Menu> (en inglés, <em>Customize → Connectors</em>).
          </Paso>
          <Paso n={2}>
            Tocá <Menu>+</Menu> y elegí <Menu>Agregar conector personalizado</Menu> (<em>Add custom connector</em>).
          </Paso>
          <Paso n={3}>
            <p>
              Nombre: <strong>uMindsIA</strong>. En la URL del servidor pegá:
            </p>
            <CopyField value={MCP_URL} label="URL" />
          </Paso>
          <Paso n={4}>
            <p>
              En <Menu>Encabezados de solicitud</Menu> (<em>Request headers</em>) agregá uno con nombre{" "}
              <code className="font-mono">authorization</code> y este valor:
            </p>
            <CopyField value={`Bearer ${key}`} label="Valor del encabezado" />
          </Paso>
          <Paso n={5}>Guardá. En un chat nuevo, activá el conector <strong>uMindsIA</strong> desde el menú de herramientas.</Paso>
          <li className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            Si no te aparece <em>Request headers</em>, tu cuenta de Claude todavía no tiene esa opción (está en prueba).
            Usá <strong>Claude Desktop</strong> o <strong>Claude Code</strong>, que funcionan siempre. En planes Team o
            Enterprise, el conector lo agrega quien administra la organización.
          </li>
        </ol>
      )}

      {destino === "desktop" && (
        <ol className="space-y-4">
          <Paso n={1}>
            Instalá <strong>Node.js</strong> si no lo tenés (
            <a href="https://nodejs.org" target="_blank" rel="noreferrer" className="text-blue-600 underline">
              nodejs.org
            </a>
            , versión LTS).
          </Paso>
          <Paso n={2}>
            En Claude Desktop, entrá a <Menu>Configuración</Menu> → <Menu>Desarrollador</Menu> →{" "}
            <Menu>Editar configuración</Menu>. Se abre el archivo <code className="font-mono">claude_desktop_config.json</code>.
          </Paso>
          <Paso n={3}>
            <p>
              Pegá esto y guardá. Si el archivo ya tiene otros servidores, agregá solo el bloque{" "}
              <code className="font-mono">"umindsai"</code> dentro de <code className="font-mono">"mcpServers"</code>.
            </p>
            <CopyField value={desktopConfig} label="Configuración" multiline />
          </Paso>
          <Paso n={4}>Cerrá Claude Desktop del todo (también desde la bandeja del sistema) y volvé a abrirlo.</Paso>
        </ol>
      )}

      {destino === "code" && (
        <ol className="space-y-4">
          <Paso n={1}>
            <p>En la terminal, corré:</p>
            <CopyField
              value={`claude mcp add --transport http umindsai ${MCP_URL} --header "Authorization: Bearer ${key}"`}
              label="Comando"
              wrap
            />
          </Paso>
          <Paso n={2}>
            Abrí Claude Code y escribí <code className="font-mono">/mcp</code>: <strong>umindsai</strong> tiene que figurar
            como conectado.
          </Paso>
        </ol>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex gap-2 rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Probalo preguntándole <em>"¿qué campañas tengo en curso?"</em> o <em>"mostrame las llamadas de ayer"</em>. Antes
            de lanzar o cambiar algo, Claude te muestra un resumen y espera tu OK.
          </span>
        </div>
        <div className="flex gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            No compartas la key: quien la tenga puede usar tu cuenta con los permisos que le diste. Si se filtra, revocala en
            esta misma pantalla.
          </span>
        </div>
      </div>
    </div>
  );
}
