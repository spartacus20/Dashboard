import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Download, PauseCircle, Plus, Repeat, Wallet, Zap, CalendarClock, TrendingDown } from "lucide-react";
import { useCallsContext } from "../context/CallsContext";
import { useCredits } from "../hooks/useCredits";
import { formatCredits } from "../lib/creditPackages";
import {
  CreditInvoice,
  CreditsTopupConfig,
  CreditsUsage,
  CreditsUsageRange,
  downloadLedgerCsv,
  fetchCreditInvoices,
  fetchCreditsUsage,
  fetchTopupConfig,
} from "../services/api/credits";
import { getMyBillingSubscription } from "../services/api/billing";
import { Button } from "../components/ui/button";
import { BuyCreditsModal } from "../components/credits/BuyCreditsModal";
import { AutoRechargeCard } from "../components/credits/AutoRechargeCard";
import { InvoicesHistory } from "../components/credits/InvoicesHistory";
import { Skeleton, SkeletonText } from "../components/ui/skeleton";

const RANGES: { id: CreditsUsageRange; label: string }[] = [
  { id: "today", label: "Hoy" },
  { id: "30d", label: "30 días" },
  { id: "90d", label: "90 días" },
];

// CSV del ledger generado por el backend (movimientos del periodo seleccionado).
async function exportLedgerCsv(clientId: string, range: CreditsUsageRange) {
  const blob = await downloadLedgerCsv(clientId, range);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `movimientos-creditos-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function StatCard({ icon, title, badge, children, hint }: { icon: React.ReactNode; title: string; badge?: React.ReactNode; children: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium text-slate-500">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-500">{icon}</span>
          {title}
        </span>
        {badge}
      </div>
      <div className="mt-3">{children}</div>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

// Barras de "Distribución del consumo por tipo" mientras carga el consumo.
function UsageBarsSkeleton() {
  return (
    <>
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-3.5 w-44" />
          </div>
          <Skeleton className="h-2.5 rounded-full" />
        </div>
      ))}
    </>
  );
}

// Carga inicial de la página, con la misma grilla que el contenido.
function CreditosSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8" aria-busy="true" aria-label="Cargando">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-10 w-44 rounded-md" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="mt-3 h-8 w-24" />
            <Skeleton className="mt-2 h-3 w-36" />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-10 w-56 rounded-lg" />
        <Skeleton className="h-10 w-36 rounded-md" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <Skeleton className="h-5 w-64" />
          <Skeleton className="mt-2 h-3.5 w-56" />
          <div className="mt-5 space-y-4"><UsageBarsSkeleton /></div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <Skeleton className="h-5 w-48" />
          <SkeletonText lines={3} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
          <Skeleton className="h-9 w-40" />
        </div>
      </div>
      <InvoicesHistory invoices={[]} loading />
    </div>
  );
}

export function Creditos() {
  const { clientId } = useCallsContext();
  const { credits, loading, refresh } = useCredits(clientId, { pollMs: 30000 });

  const [range, setRange] = useState<CreditsUsageRange>("30d");
  const [usage, setUsage] = useState<CreditsUsage | null>(null);
  const [config, setConfig] = useState<CreditsTopupConfig | null>(null);
  const [invoices, setInvoices] = useState<CreditInvoice[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState(true);
  const [renewal, setRenewal] = useState<string | null>(null);
  const [buyOpen, setBuyOpen] = useState(false);

  const loadUsage = useCallback(async () => {
    if (!clientId) return;
    try {
      setUsage(await fetchCreditsUsage(clientId, range));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo cargar el consumo");
    }
  }, [clientId, range]);

  const loadConfig = useCallback(async () => {
    if (!clientId) return;
    try {
      setConfig(await fetchTopupConfig(clientId));
    } catch {
      setConfig(null);
    }
  }, [clientId]);

  const loadInvoices = useCallback(async () => {
    if (!clientId) return;
    try {
      setInvoices(await fetchCreditInvoices(clientId));
    } catch {
      setInvoices([]);
    } finally {
      setInvoicesLoading(false);
    }
  }, [clientId]);

  useEffect(() => { void loadUsage(); }, [loadUsage]);
  useEffect(() => { void loadConfig(); void loadInvoices(); }, [loadConfig, loadInvoices]);

  // Próxima renovación: solo si hay una suscripción con fecha real; si no, "—".
  useEffect(() => {
    if (!clientId) return;
    getMyBillingSubscription(clientId)
      .then((sub) => setRenewal(sub?.current_period_end ?? null))
      .catch(() => setRenewal(null));
  }, [clientId]);

  const handlePurchased = useCallback(() => {
    void refresh();
    void loadUsage();
    void loadInvoices();
    void loadConfig();
  }, [refresh, loadUsage, loadInvoices, loadConfig]);

  // Vuelta de Stripe Checkout (?credits=pending|cancelled): el webhook acredita en segundo plano.
  useEffect(() => {
    if (!clientId) return;
    const params = new URLSearchParams(window.location.search);
    const result = params.get("credits");
    if (!result) return;
    window.history.replaceState({}, "", "/dashboard/creditos");
    if (result === "cancelled") {
      toast.info("Compra cancelada: no se ha cobrado nada");
      return;
    }
    toast.success("Pago recibido: tus créditos se añadirán en unos segundos");
    handlePurchased();
    const timer = window.setTimeout(handlePurchased, 4000);
    return () => window.clearTimeout(timer);
  }, [clientId, handlePurchased]);

  if (loading && !credits) {
    return <CreditosSkeleton />;
  }
  if (!credits || !clientId) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Wallet className="mx-auto mb-3 h-8 w-8 text-slate-300" />
          <h1 className="text-lg font-semibold text-slate-900">Créditos</h1>
          <p className="mt-1 text-sm text-slate-500">Tu cuenta no usa créditos prepago.</p>
        </div>
      </div>
    );
  }

  const balance = credits.balance_credits;
  const auto = config?.auto_topup;
  const maxPercent = Math.max(1, ...(usage?.by_type.map((t) => t.percent) ?? [1]));

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Créditos</h1>
          <p className="text-sm text-slate-500">Cada llamada descuenta créditos según su duración.</p>
        </div>
        <Button type="button" onClick={() => setBuyOpen(true)} className="bg-orange-500 text-white hover:bg-orange-600">
          <Plus className="mr-1.5 h-4 w-4" />
          {balance <= 0 ? "Recargar" : "Comprar créditos"}
        </Button>
      </div>

      {credits.blocked && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
          <span>Sin créditos: no se pueden lanzar llamadas y las campañas en curso se pausaron. Recarga para volver a lanzar.</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Wallet className="h-4 w-4" />}
          title="Saldo disponible"
          badge={<span className="rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700">En vivo</span>}
          hint={`≈ ${formatCredits(Math.max(0, credits.approx_minutes))} minutos de llamada`}
        >
          <p className={`text-3xl font-bold tabular-nums ${balance <= 0 ? "text-red-600" : "text-slate-900"}`}>{formatCredits(balance)}</p>
        </StatCard>

        <StatCard icon={<TrendingDown className="h-4 w-4" />} title="Créditos usados" hint="Últimos 30 días">
          <p className="text-3xl font-bold tabular-nums text-slate-900">{usage ? formatCredits(usage.used_30d_credits) : "—"}</p>
        </StatCard>

        <StatCard
          icon={<Repeat className="h-4 w-4" />}
          title="Recarga automática"
          badge={
            config && (
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${auto?.enabled ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700"}`}>
                {auto?.enabled ? "Activa" : "Pausada"}
              </span>
            )
          }
        >
          <p className="text-sm font-medium text-slate-700">
            {!config
              ? "—"
              : auto?.enabled
                ? `Recarga ${formatCredits(config?.packages.find((p) => p.code === auto.package_code)?.credits ?? 0)} al llegar a ${formatCredits(auto.threshold_credits)}`
                : "Elige umbral y presupuesto"}
          </p>
        </StatCard>

        <StatCard icon={<CalendarClock className="h-4 w-4" />} title="Próxima renovación">
          <p className="text-3xl font-bold tabular-nums text-slate-900">
            {renewal ? new Date(renewal).toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
          </p>
        </StatCard>
      </div>

      {credits.paused_campaigns.length > 0 && (
        <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
          <p className="flex items-center gap-2 font-medium">
            <PauseCircle className="h-4 w-4 shrink-0" />
            Campañas pausadas por falta de créditos
          </p>
          <ul className="ml-6 mt-1 list-disc">
            {credits.paused_campaigns.map((c) => (
              <li key={`${c.provider}:${c.campaign_id}`}>{c.campaign_name || c.campaign_id}</li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-orange-700">Con la recarga automática activa se reanudan solas al volver a tener saldo; si no, reanúdalas desde Campañas.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                range === r.id ? "bg-orange-500 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={!usage || usage.movements.length === 0}
          onClick={() =>
            void exportLedgerCsv(clientId, range).catch((err) =>
              toast.error(err instanceof Error ? err.message : "No se pudo exportar el CSV"))
          }
        >
          <Download className="mr-1.5 h-4 w-4" />
          Exportar CSV
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
            <Zap className="h-5 w-5 text-orange-500" />
            Distribución del consumo por tipo
          </h3>
          {usage ? (
            <p className="text-sm text-slate-500">{`${formatCredits(usage.used_credits)} créditos en el periodo seleccionado`}</p>
          ) : (
            <Skeleton className="mt-1 h-3.5 w-56" />
          )}
          <div className="mt-5 space-y-4">
            {!usage && <UsageBarsSkeleton />}
            {usage && usage.by_type.length === 0 && <p className="text-sm text-slate-500">No hay consumo en este periodo.</p>}
            {usage?.by_type.map((t) => (
              <div key={t.type}>
                <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">{t.label}</span>
                  <span className="tabular-nums text-slate-600">
                    {formatCredits(t.credits)} créditos · {t.percent.toLocaleString("es-ES")} % · {formatCredits(t.count)} {t.count === 1 ? "llamada" : "llamadas"}
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-orange-500" style={{ width: `${(t.percent / maxPercent) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {config ? (
          <AutoRechargeCard clientId={clientId} config={config} onConfigChange={setConfig} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
            No se pudo cargar la recarga automática.
          </div>
        )}
      </div>

      <InvoicesHistory invoices={invoices} loading={invoicesLoading} />

      <BuyCreditsModal
        open={buyOpen}
        onOpenChange={setBuyOpen}
        clientId={clientId}
        paymentMethod={config?.payment_method ?? null}
        onPurchased={handlePurchased}
      />
    </div>
  );
}
