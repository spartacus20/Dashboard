import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, CreditCard, Loader2 } from "lucide-react";
import {
  CREDIT_PACKAGES,
  DEFAULT_PACKAGE_CODE,
  MAX_AMOUNT_CENTS,
  MIN_AMOUNT_CENTS,
  centsToCredits,
  creditsToCents,
  feeCents,
  formatCredits,
  formatEurCents,
  isValidAmountCents,
  parseEurInputToCents,
} from "../../lib/creditPackages";
import { CreditsPaymentMethod, purchaseCredits } from "../../services/api/credits";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";

interface BuyCreditsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  clientId: string;
  paymentMethod: CreditsPaymentMethod | null;
  onPurchased: () => void;
}

export function BuyCreditsModal({ open, onOpenChange, clientId, paymentMethod, onPurchased }: BuyCreditsModalProps) {
  const [selected, setSelected] = useState<string | null>(DEFAULT_PACKAGE_CODE);
  const [custom, setCustom] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setSelected(DEFAULT_PACKAGE_CODE);
      setCustom("");
      setError(null);
    }
  }, [open]);

  const customCents = custom.trim() === "" ? null : parseEurInputToCents(custom);
  const customInvalid = custom.trim() !== "" && (customCents === null || !isValidAmountCents(customCents));
  const amountCents = useMemo(() => {
    if (custom.trim() !== "") return customCents !== null && isValidAmountCents(customCents) ? customCents : null;
    const pkg = CREDIT_PACKAGES.find((p) => p.code === selected);
    return pkg ? creditsToCents(pkg.credits) : null;
  }, [custom, customCents, selected]);

  const fee = amountCents !== null ? feeCents(amountCents) : null;
  const credits = amountCents !== null ? centsToCredits(amountCents) : null;

  const handleSubmit = async () => {
    if (amountCents === null || credits === null) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await purchaseCredits(
        clientId,
        custom.trim() === "" ? { packageId: selected as string } : { amountEur: amountCents / 100 },
      );
      if ("checkoutUrl" in result) {
        // Sin tarjeta guardada (o el banco pide confirmación): pago seguro en Stripe, que además guarda la tarjeta.
        window.location.assign(result.checkoutUrl);
        return;
      }
      toast.success(`Compra completada: +${formatCredits(result.credits)} créditos`);
      onPurchased();
      onOpenChange(false);
    } catch (err) {
      // 402: tarjeta rechazada (el backend ya dejó constancia; no se acreditó nada).
      setError(err instanceof Error ? err.message : "No se pudo completar la compra");
    } finally {
      setSubmitting(false);
    }
  };

  const buyLabel = credits !== null && amountCents !== null
    ? `Comprar ${formatCredits(credits)} créditos · ${formatEurCents(amountCents)}`
    : "Comprar créditos";

  return (
    <Dialog open={open} onOpenChange={(v) => !submitting && onOpenChange(v)}>
      <DialogContent className="max-w-lg rounded-2xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 text-left">
          <DialogTitle className="text-xl text-slate-900">Comprar créditos</DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            La tarjeta guardada como método de pago se cobrará automáticamente.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-5 space-y-5">
          <div className="grid grid-cols-2 gap-3">
            {CREDIT_PACKAGES.map((pkg) => {
              const active = custom.trim() === "" && selected === pkg.code;
              return (
                <button
                  key={pkg.code}
                  type="button"
                  onClick={() => {
                    setSelected(pkg.code);
                    setCustom("");
                  }}
                  className={`rounded-xl border px-4 py-3 text-left transition-colors ${
                    active
                      ? "border-orange-500 bg-orange-50 ring-1 ring-orange-500"
                      : "border-slate-200 bg-white hover:border-orange-300"
                  }`}
                >
                  <span className="block text-base font-semibold text-slate-900 tabular-nums">
                    {formatCredits(pkg.credits)} créditos
                  </span>
                  <span className={`block text-sm tabular-nums ${active ? "text-orange-700" : "text-slate-500"}`}>
                    {formatEurCents(creditsToCents(pkg.credits))}
                  </span>
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="credits-custom-amount" className="block text-sm font-medium text-slate-700 mb-1.5">
              O escribe el importe que prefieras
            </label>
            <div className="relative">
              <input
                id="credits-custom-amount"
                type="text"
                inputMode="decimal"
                placeholder="Importe en euros"
                value={custom}
                onChange={(e) => {
                  setCustom(e.target.value);
                  setError(null);
                }}
                className={`w-full rounded-lg border bg-white px-3 py-2.5 pr-9 text-sm tabular-nums focus:outline-none focus:ring-2 ${
                  customInvalid
                    ? "border-red-400 focus:ring-red-200"
                    : "border-slate-300 focus:border-orange-500 focus:ring-orange-200"
                }`}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-slate-500">€</span>
            </div>
            <p className={`mt-1.5 text-xs ${customInvalid ? "text-red-600" : "text-slate-500"}`}>
              Entre {formatEurCents(MIN_AMOUNT_CENTS)} y {formatEurCents(MAX_AMOUNT_CENTS)}.
            </p>
            <p className="text-xs text-slate-500">1 crédito = 0,01 €</p>
          </div>

          {amountCents !== null && fee !== null && credits !== null && (
            <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600 space-y-1">
              <div className="flex justify-between"><span>{formatCredits(credits)} créditos</span><span className="tabular-nums">{formatEurCents(amountCents)}</span></div>
              <div className="flex justify-between"><span>Comisión de la tarjeta</span><span className="tabular-nums">{formatEurCents(fee)}</span></div>
              <div className="flex justify-between font-semibold text-slate-900"><span>Total a cobrar</span><span className="tabular-nums">{formatEurCents(amountCents + fee)}</span></div>
            </div>
          )}

          <p className="text-xs text-slate-500">
            La comisión de la tarjeta (3,25 % + 0,25 €) la cobra el procesador de pagos y se suma al pagar.
          </p>

          {paymentMethod ? (
            <p className="flex items-center gap-2 text-xs text-slate-600">
              <CreditCard className="w-4 h-4 text-slate-400" />
              <span className="capitalize">{paymentMethod.brand}</span> ···· {paymentMethod.last4} · caduca{" "}
              {String(paymentMethod.exp_month).padStart(2, "0")}/{String(paymentMethod.exp_year).slice(-2)}
            </p>
          ) : (
            <p className="flex items-start gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2.5 text-sm text-orange-900">
              <CreditCard className="w-4 h-4 mt-0.5 shrink-0 text-orange-500" />
              <span>
                Aún no tienes una tarjeta guardada. Te llevaremos a un pago seguro de Stripe: la tarjeta
                quedará guardada como método de pago para las próximas compras y la recarga automática.
              </span>
            </p>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <span className="text-xs text-slate-500">Precio sin IVA</span>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" disabled={submitting} onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={submitting || amountCents === null}
              onClick={() => void handleSubmit()}
              className="bg-orange-500 text-white hover:bg-orange-600"
            >
              {submitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {buyLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
