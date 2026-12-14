import { BASE_URL } from './config';
import { authedFetch } from './http';

// Créditos prepago del cliente (backend: GET /api/credits/:clientId).
// Solo algunos clientes los tienen: al resto el backend les responde { enabled: false }
// y la UI no muestra nada. El cliente ve SOLO créditos (nunca dinero).

export interface CreditsPausedCampaign {
  provider: 'batch' | 'callshift';
  campaign_id: string;
  campaign_name: string | null;
  stopped_at: string | null;
}

export interface CreditsMovement {
  kind: 'usage' | 'grant' | 'adjustment' | 'purchase';
  day: string; // YYYY-MM-DD en la zona pedida
  credits: number; // negativo en consumo
  calls: number | null;
  duration_ms: number | null;
  note: string | null;
  created_at: string;
}

export interface CreditsEnabled {
  enabled: true;
  balance_credits: number; // puede ser negativo
  rate_per_minute: number;
  approx_minutes: number;
  blocked: boolean; // sin créditos: no puede lanzar llamadas
  stopped_at: string | null;
  paused_campaigns: CreditsPausedCampaign[]; // frenadas por falta de créditos y sin reanudar
  movements: CreditsMovement[];
}

export type CreditsInfo = { enabled: false } | CreditsEnabled;

export const CREDITS_MOVEMENT_DAYS = 30;

export function browserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export async function fetchCredits(
  clientId: string,
  opts: { tz?: string; days?: number } = {},
): Promise<CreditsInfo> {
  const qs = new URLSearchParams({
    tz: opts.tz ?? browserTimezone(),
    days: String(opts.days ?? CREDITS_MOVEMENT_DAYS),
  });
  const res = await authedFetch(`${BASE_URL}/api/credits/${encodeURIComponent(clientId)}?${qs}`, {
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string })?.error || `Error ${res.status}`);
  return data as CreditsInfo;
}

// ─── Recarga de créditos (Stripe, solo backend: sin Stripe.js) ───────────────

export type CreditsUsageRange = 'today' | '30d' | '90d';

export interface CreditsUsageByType {
  type: string; // 'voice'
  label: string; // 'Voz IA'
  credits: number;
  count: number; // llamadas
  percent: number;
}

export interface CreditsUsage {
  enabled: boolean;
  range: string;
  used_credits: number;
  used_30d_credits: number;
  by_type: CreditsUsageByType[];
  movements: CreditsMovement[];
}

export interface CreditsPaymentMethod {
  id: string;
  brand: string;
  last4: string;
  exp_month: number;
  exp_year: number;
}

export interface CreditsPackage {
  code: string; // credits_5k | credits_15k | credits_50k | credits_150k
  credits: number;
  label: string;
  amount_cents: number;
  fee_cents: number;
  total_cents: number;
}

export type AutoTopupStatus = 'idle' | 'in_flight' | 'action_required' | 'failed';

export interface CreditsTopupConfig {
  auto_topup: {
    enabled: boolean;
    threshold_credits: number;
    package_code: string;
    status: AutoTopupStatus;
    last_error: string | null;
    last_at: string | null;
  };
  notifications: { enabled: boolean; notify_below_credits: number | null };
  payment_method: CreditsPaymentMethod | null;
  packages: CreditsPackage[];
  default_package_code: string;
}

export type CreditInvoiceStatus = 'paid' | 'failed' | 'pending';

export interface CreditInvoice {
  id: string;
  created_at: string | null;
  concept: string;
  credits: number;
  net_cents: number;
  processing_fee_cents: number;
  total_cents: number;
  currency: string;
  status: CreditInvoiceStatus;
  kind: 'purchase' | 'auto_topup';
  hosted_invoice_url: string | null;
  invoice_pdf: string | null;
}

export type PurchaseResult =
  | { charged: true; credits: number; balance: number }
  | { checkoutUrl: string };

export class CreditsApiError extends Error {
  code?: string;
  status?: number;
  constructor(message: string, code?: string, status?: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const creditsUrl = (clientId: string, path: string) =>
  `${BASE_URL}/api/credits/${encodeURIComponent(clientId)}${path}`;

async function creditsRequest<T>(clientId: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await authedFetch(creditsUrl(clientId, path), { cache: 'no-store', ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data as { error?: string; code?: string };
    throw new CreditsApiError(err.error || `Error ${res.status}`, err.code, res.status);
  }
  return data as T;
}

const jsonBody = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

export const fetchCreditsUsage = (clientId: string, range: CreditsUsageRange) =>
  creditsRequest<CreditsUsage>(clientId, `/usage?${new URLSearchParams({ range, tz: browserTimezone() })}`);

export const fetchTopupConfig = (clientId: string) => creditsRequest<CreditsTopupConfig>(clientId, '/config');

// Historial de facturas: el backend lo lee en vivo de Stripe.
export const fetchCreditInvoices = async (clientId: string) =>
  (await creditsRequest<{ invoices: CreditInvoice[] }>(clientId, '/invoices')).invoices;

// Compra manual: un paquete (packageId) o un importe libre (amountEur). Con tarjeta guardada se cobra al
// momento (`charged`); si no hay tarjeta o el banco pide 3DS, el backend devuelve un `checkoutUrl` de Stripe.
// Tarjeta rechazada → CreditsApiError con status 402.
export const purchaseCredits = (clientId: string, body: { packageId: string } | { amountEur: number }) =>
  creditsRequest<PurchaseResult>(clientId, '/purchase', jsonBody('POST', body));

export const saveAutoTopup = (
  clientId: string,
  body: { enabled: boolean; threshold_credits: number; packageId: string },
) => creditsRequest<CreditsTopupConfig>(clientId, '/auto-topup', jsonBody('PATCH', body));

export const saveNotifications = (clientId: string, body: { enabled: boolean; notify_below_credits: number }) =>
  creditsRequest<CreditsTopupConfig>(clientId, '/notifications', jsonBody('PATCH', body));

// Customer Portal de Stripe: gestionar la tarjeta guardada.
export const createWalletPortal = (clientId: string) =>
  creditsRequest<{ url: string }>(clientId, '/wallet-portal', { method: 'POST', body: '{}' });

// CSV del ledger (movimientos del periodo) generado por el backend.
export async function downloadLedgerCsv(clientId: string, range: CreditsUsageRange): Promise<Blob> {
  const res = await authedFetch(creditsUrl(clientId, `/ledger/export?${new URLSearchParams({ range, tz: browserTimezone() })}`), {
    cache: 'no-store',
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new CreditsApiError((data as { error?: string }).error || `Error ${res.status}`, undefined, res.status);
  }
  return res.blob();
}
