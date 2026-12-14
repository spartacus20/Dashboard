import { AlertTriangle, Coins } from "lucide-react";
import { useCallsContext } from "../context/CallsContext";
import { useCredits } from "../hooks/useCredits";
import { formatCredits } from "../lib/creditPackages";
import { navigateDashboard } from "../lib/dashboardRoute";

/**
 * Resumen del saldo de créditos prepago con acceso a la página Créditos (recarga,
 * consumo e historial). No renderiza nada si el cliente no tiene créditos (o mientras
 * carga / si falla el pedido).
 */
export function CreditsCard() {
  const { clientId } = useCallsContext();
  const { credits } = useCredits(clientId);
  if (!credits) return null;

  const balance = credits.balance_credits;
  const empty = balance <= 0;

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden lg:col-span-2">
      <div className="px-6 py-5 border-b border-slate-100">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Coins className="w-5 h-5 text-slate-400" />
          Créditos
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Cada llamada descuenta créditos según su duración.
        </p>
      </div>

      <div className="px-6 py-6 space-y-4">
        {credits.blocked && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
            <span>
              Sin créditos: no se pueden lanzar llamadas y las campañas en curso se pausaron.
              Recarga para volver a lanzar.
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-slate-500">Saldo disponible</p>
            <p className={`text-4xl font-bold tabular-nums ${empty ? "text-red-600" : "text-slate-900"}`}>
              {formatCredits(balance)}
              <span className="ml-2 text-base font-medium text-slate-500">créditos</span>
            </p>
            <p className="mt-1 text-sm text-slate-600">
              ≈ {formatCredits(Math.max(0, credits.approx_minutes))} minutos de llamada
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigateDashboard("creditos")}
            className="rounded-md bg-orange-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-orange-600"
          >
            {empty ? "Recargar" : "Comprar créditos"}
          </button>
        </div>
      </div>
    </div>
  );
}
