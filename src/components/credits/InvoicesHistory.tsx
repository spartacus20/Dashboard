import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Receipt } from "lucide-react";
import { formatCredits, formatEurCents } from "../../lib/creditPackages";
import { CreditInvoice, CreditInvoiceStatus } from "../../services/api/credits";
import { Button } from "../ui/button";
import { SkeletonTableRows } from "../ui/skeleton";

// Vista inicial: las 5 últimas; "Ver todas" despliega el historial paginado de 10 en 10.
const PREVIEW_SIZE = 5;
const PAGE_SIZE = 10;

const STATUS: Record<CreditInvoiceStatus, { label: string; className: string }> = {
  paid: { label: "Pagada", className: "bg-emerald-50 text-emerald-700" },
  failed: { label: "Fallida", className: "bg-red-50 text-red-700" },
  pending: { label: "Pendiente", className: "bg-amber-50 text-amber-700" },
};

const formatDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("es-ES", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

function DocumentLinks({ invoice }: { invoice: CreditInvoice }) {
  const links = [
    { href: invoice.hosted_invoice_url, label: "Ver factura" },
    { href: invoice.invoice_pdf, label: "PDF" },
  ].filter((l): l is { href: string; label: string } => !!l.href);

  if (links.length === 0) return <span className="text-slate-400">Pendiente</span>;
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {links.map((l) => (
        <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-orange-600 hover:text-orange-700 hover:underline">
          {l.label}
          <ExternalLink className="w-3 h-3" />
        </a>
      ))}
    </span>
  );
}

export function InvoicesHistory({ invoices, loading }: { invoices: CreditInvoice[]; loading: boolean }) {
  // null = vista previa (5); número = página del historial completo (de 10 en 10).
  const [page, setPage] = useState<number | null>(null);
  const pages = Math.max(Math.ceil(invoices.length / PAGE_SIZE), 1);

  useEffect(() => {
    if (page !== null && page > pages) setPage(pages);
  }, [page, pages]);

  const visible = page === null
    ? invoices.slice(0, PREVIEW_SIZE)
    : invoices.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 px-6 py-5 border-b border-slate-100">
        <Receipt className="w-5 h-5 text-orange-500" />
        <h3 className="text-lg font-semibold text-slate-900">Historial de facturas</h3>
      </div>
      {!loading && invoices.length === 0 ? (
        <p className="px-6 py-8 text-sm text-slate-500">Todavía no has comprado créditos.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-3 font-medium">Fecha</th>
                  <th className="px-3 py-3 font-medium">Concepto</th>
                  <th className="px-3 py-3 font-medium text-right">Importe</th>
                  <th className="px-3 py-3 font-medium text-right">Comisión</th>
                  <th className="px-3 py-3 font-medium text-right">Total</th>
                  <th className="px-3 py-3 font-medium">Estado</th>
                  <th className="px-3 py-3 font-medium">Tipo</th>
                  <th className="px-6 py-3 font-medium">Factura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100" aria-busy={loading}>
                {loading ? (
                  <SkeletonTableRows rows={PREVIEW_SIZE} cols={8} cellClassName="px-4 py-3.5" rowClassName="bg-white" />
                ) : visible.map((inv) => {
                  const st = STATUS[inv.status];
                  return (
                    <tr key={inv.id}>
                      <td className="px-6 py-3 whitespace-nowrap text-slate-600">{formatDate(inv.created_at)}</td>
                      <td className="px-3 py-3 whitespace-nowrap font-medium text-slate-800">{formatCredits(inv.credits)} créditos</td>
                      <td className="px-3 py-3 text-right tabular-nums">{formatEurCents(inv.net_cents)}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-600">{formatEurCents(inv.processing_fee_cents)}</td>
                      <td className="px-3 py-3 text-right tabular-nums font-medium">{formatEurCents(inv.total_cents)}</td>
                      <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${st.className}`}>{st.label}</span></td>
                      <td className="px-3 py-3 whitespace-nowrap text-slate-600">{inv.kind === "auto_topup" ? "Recarga automática" : "Compra manual"}</td>
                      <td className="px-6 py-3"><DocumentLinks invoice={inv} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {(invoices.length > PREVIEW_SIZE) && (
            <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-6 py-3 text-sm">
              {page === null ? (
                <>
                  <span className="text-slate-500">Mostrando {PREVIEW_SIZE} de {invoices.length}</span>
                  <Button type="button" variant="outline" size="sm" onClick={() => setPage(1)}>Ver todas</Button>
                </>
              ) : (
                <>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setPage(null)}>Ver menos</Button>
                  <span className="flex items-center gap-2 text-slate-600">
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Página anterior">
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    Página {page} de {pages}
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Página siguiente">
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </span>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
