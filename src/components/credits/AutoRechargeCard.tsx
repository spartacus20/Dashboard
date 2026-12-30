import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Bell, CreditCard, Info, Loader2, Pause, Play } from "lucide-react";
import { CREDIT_PACKAGES, creditsToCents, formatCredits, formatEurCents } from "../../lib/creditPackages";
import {
  CreditsApiError,
  CreditsTopupConfig,
  createWalletPortal,
  saveAutoTopup,
  saveNotifications,
} from "../../services/api/credits";
import { Button } from "../ui/button";

// "Al agotarse" = 0 créditos.
const RECHARGE_THRESHOLDS = [0, 1000, 5000, 10000];
const ALERT_THRESHOLDS = [1000, 5000, 10000, 20000];

const selectClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200 disabled:opacity-60";

function InfoTip({ text }: { text: string }) {
  return (
    <span className="group relative inline-flex">
      <Info className="w-3.5 h-3.5 text-slate-400" aria-label={text} />
      <span
        role="tooltip"
        className="pointer-events-none absolute left-1/2 top-full z-10 mt-1.5 hidden w-56 -translate-x-1/2 rounded-md bg-slate-900 px-2.5 py-1.5 text-xs font-normal text-white shadow-lg group-hover:block"
      >
        {text}
      </span>
    </span>
  );
}

function Toggle({ checked, disabled, onChange, label }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-60 ${
        checked ? "bg-orange-500" : "bg-slate-300"
      }`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : "translate-x-0.5"}`} />
    </button>
  );
}

interface AutoRechargeCardProps {
  clientId: string;
  config: CreditsTopupConfig;
  onConfigChange: (config: CreditsTopupConfig) => void;
}

export function AutoRechargeCard({ clientId, config, onConfigChange }: AutoRechargeCardProps) {
  const [threshold, setThreshold] = useState(config.auto_topup.threshold_credits);
  const [packageCode, setPackageCode] = useState(config.auto_topup.package_code);
  const [saving, setSaving] = useState(false);
  const [savingAlert, setSavingAlert] = useState(false);
  const [openingCard, setOpeningCard] = useState(false);

  // Si el servidor cambia la configuración (p. ej. pausa por fallo de pago), se refleja aquí.
  useEffect(() => {
    setThreshold(config.auto_topup.threshold_credits);
    setPackageCode(config.auto_topup.package_code);
  }, [config.auto_topup.threshold_credits, config.auto_topup.package_code]);

  const active = config.auto_topup.enabled;
  const card = config.payment_method;
  const notif = config.notifications;
  const alertThreshold = notif.notify_below_credits ?? ALERT_THRESHOLDS[1];
  const selectedPackage = config.packages.find((p) => p.code === packageCode) ?? config.packages[0];
  const amount = selectedPackage?.credits ?? CREDIT_PACKAGES[1].credits;
  const status = config.auto_topup.status;

  const thresholdOptions = Array.from(new Set([...RECHARGE_THRESHOLDS, threshold])).sort((a, b) => a - b);
  const alertOptions = Array.from(new Set([...ALERT_THRESHOLDS, alertThreshold])).sort((a, b) => a - b);

  const persist = async (enabled: boolean, nextThreshold = threshold, nextPackage = packageCode) => {
    setSaving(true);
    try {
      onConfigChange(await saveAutoTopup(clientId, { enabled, threshold_credits: nextThreshold, packageId: nextPackage }));
      if (enabled !== active) toast.success(enabled ? "Recarga automática activada" : "Recarga automática pausada");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar la recarga automática");
      setThreshold(config.auto_topup.threshold_credits);
      setPackageCode(config.auto_topup.package_code);
    } finally {
      setSaving(false);
    }
  };

  const persistAlert = async (enabled: boolean, nextThreshold: number) => {
    setSavingAlert(true);
    try {
      onConfigChange(await saveNotifications(clientId, { enabled, notify_below_credits: nextThreshold }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "No se pudo guardar el aviso de saldo bajo");
    } finally {
      setSavingAlert(false);
    }
  };

  const handleCard = async () => {
    setOpeningCard(true);
    try {
      // Customer Portal de Stripe: la tarjeta se guarda con la primera compra por Checkout.
      const { url } = await createWalletPortal(clientId);
      window.location.assign(url);
    } catch (err) {
      if (err instanceof CreditsApiError && err.code === "no_stripe_customer") {
        toast.info("Compra créditos una vez para guardar tu tarjeta; después podrás gestionarla aquí.");
      } else {
        toast.error(err instanceof Error ? err.message : "No se pudo abrir el método de pago");
      }
      setOpeningCard(false);
    }
  };

  const summary =
    threshold === 0
      ? `Al llegar a 0 créditos se recargan ${formatCredits(amount)} créditos con tu tarjeta.`
      : `Al bajar de ${formatCredits(threshold)} créditos se recargan ${formatCredits(amount)} créditos con tu tarjeta.`;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Recarga automática</h3>
          <p className="text-sm text-slate-500">Recarga tus créditos sin cortes</p>
        </div>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
            active ? "bg-emerald-50 text-emerald-700" : "bg-orange-50 text-orange-700"
          }`}
        >
          {active ? "Activa" : "Pausada"}
        </span>
      </div>

      {config.auto_topup.last_error && (status === "failed" || status === "action_required") && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {status === "action_required"
            ? `Hace falta tu acción para la recarga automática: ${config.auto_topup.last_error}. Revisa tu método de pago.`
            : `La última recarga automática falló: ${config.auto_topup.last_error}. Se reintentará en unos minutos.`}
        </p>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ar-threshold" className="mb-1.5 block text-sm font-medium text-slate-700">
            Recargar cuando el saldo llegue a
          </label>
          <select
            id="ar-threshold"
            className={selectClass}
            value={threshold}
            disabled={saving}
            onChange={(e) => {
              const v = Number(e.target.value);
              setThreshold(v);
              if (active) void persist(true, v, packageCode);
            }}
          >
            {thresholdOptions.map((t) => (
              <option key={t} value={t}>{t === 0 ? "Al agotarse" : `${formatCredits(t)} créditos`}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="ar-amount" className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700">
            Cantidad a recargar
            <InfoTip text="Créditos que se compran cada vez que se dispara la recarga. La comisión de la tarjeta se suma al cobro." />
          </label>
          <select
            id="ar-amount"
            className={selectClass}
            value={packageCode}
            disabled={saving}
            onChange={(e) => {
              setPackageCode(e.target.value);
              if (active) void persist(true, threshold, e.target.value);
            }}
          >
            {CREDIT_PACKAGES.map((p) => (
              <option key={p.code} value={p.code}>{formatCredits(p.credits)} créditos · {formatEurCents(creditsToCents(p.credits))}</option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-3 text-sm text-slate-600">{summary}</p>
      {card && (
        <p className="mt-1 text-xs text-slate-500">
          Tarjeta: <span className="capitalize">{card.brand}</span> ···· {card.last4}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={openingCard} onClick={() => void handleCard()}>
          {openingCard ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CreditCard className="w-4 h-4 mr-2" />}
          Método de pago
        </Button>
        <Button
          type="button"
          disabled={saving || (!active && !card)}
          title={!active && !card ? "Guarda una tarjeta para activar la recarga automática" : undefined}
          onClick={() => void persist(!active)}
          className="bg-orange-100 text-orange-800 hover:bg-orange-200"
        >
          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : active ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
          {active ? "Pausar" : "Activar"}
        </Button>
      </div>

      <div className="mt-5 rounded-xl bg-slate-50 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
              <Bell className="w-4 h-4 text-slate-500" />
              Aviso de saldo bajo
              <InfoTip text="Te enviamos un email una sola vez cada vez que el saldo baja del umbral." />
            </p>
            <p className="mt-0.5 text-sm text-slate-500">Te avisamos por email antes de quedarte sin créditos.</p>
          </div>
          <Toggle
            checked={notif.enabled}
            disabled={savingAlert}
            label="Aviso de saldo bajo"
            onChange={(v) => void persistAlert(v, alertThreshold)}
          />
        </div>
        <div className="mt-3">
          <label htmlFor="alert-threshold" className="mb-1.5 block text-sm font-medium text-slate-700">Avisar al bajar de</label>
          <select
            id="alert-threshold"
            className={selectClass}
            value={alertThreshold}
            disabled={savingAlert}
            onChange={(e) => void persistAlert(notif.enabled, Number(e.target.value))}
          >
            {alertOptions.map((t) => (
              <option key={t} value={t}>{formatCredits(t)} créditos</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
