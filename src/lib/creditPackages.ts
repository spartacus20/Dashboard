// Paquetes y reglas de precio de la recarga de créditos. Misma constante que el backend
// (mas-sol-dashboard/src/services/credits/packages.js): mantenerlas iguales.
// 1 crédito = 0,01 € = 1 céntimo. Precios sin IVA.
export const CENTS_PER_CREDIT = 1;
export const MIN_AMOUNT_CENTS = 1000; // 10,00 €
export const MAX_AMOUNT_CENTS = 1000000; // 10.000,00 €
export const FEE_PERCENT_BP = 325; // 3,25 % (puntos básicos de 1/10000)
export const FEE_FIXED_CENTS = 25; // 0,25 €

// `code` es el packageId de la API (y el metadata.package_code de Stripe).
export const CREDIT_PACKAGES = [
  { code: 'credits_5k', credits: 5000 },
  { code: 'credits_15k', credits: 15000 },
  { code: 'credits_50k', credits: 50000 },
  { code: 'credits_150k', credits: 150000 },
] as const;
export const DEFAULT_PACKAGE_CODE = 'credits_15k';

// es-ES no agrupa los miles de 4 cifras por defecto ("5000"): se fuerza "5.000".
const ALWAYS = { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions;
const numberFormat = new Intl.NumberFormat('es-ES', ALWAYS);
const eurFormat = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  ...ALWAYS,
});

export const formatCredits = (value: number): string => numberFormat.format(value);
export const formatEurCents = (cents: number): string => `${eurFormat.format(cents / 100)} €`;

export const creditsToCents = (credits: number): number => credits * CENTS_PER_CREDIT;
export const centsToCredits = (cents: number): number => cents / CENTS_PER_CREDIT;

// Comisión de la tarjeta: importe × 3,25 % + 0,25 €, redondeada al céntimo.
export const feeCents = (amountCents: number): number =>
  Math.round(amountCents * (FEE_PERCENT_BP / 10000)) + FEE_FIXED_CENTS;

export const isValidAmountCents = (cents: number): boolean =>
  Number.isInteger(cents) && cents >= MIN_AMOUNT_CENTS && cents <= MAX_AMOUNT_CENTS;

// "150", "150,5", "1.500,25", "10.5" → céntimos; null si no es un importe válido (máx. 2 decimales).
export function parseEurInputToCents(raw: string): number | null {
  let clean = raw.trim().replace(/\s/g, '');
  if (clean.includes(',')) clean = clean.replace(/\./g, '').replace(',', '.');
  else if (!/^\d+\.\d{1,2}$/.test(clean)) clean = clean.replace(/\./g, ''); // puntos = miles
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}
