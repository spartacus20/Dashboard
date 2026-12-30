import React from 'react';
import { Input } from '../ui/input';
import type { ReportProduct } from '../../api';

// Datos fijos del reporte por llamada, uno por producto: el producto es el agente sin el cliente
// ni la versión, así "Seller PT V1.2" y "Seller PT V1.6" comparten lo cargado.

export type ReportProductRow = ReportProduct & { key: string };
type Field = 'bot' | 'vertical' | 'message';

const FIELDS: { field: Field; title: string; placeholder: string }[] = [
  { field: 'bot', title: 'Nombre del bot', placeholder: 'Ej. GEDC_MELI_BR_VOZ_Sellers_OUT' },
  { field: 'vertical', title: 'Vertical', placeholder: 'Ej. Sellers' },
  { field: 'message', title: 'Cód. mensaje', placeholder: '1' },
];

const nf = new Intl.NumberFormat('es-ES');

// Claros, como los selects del modal (el Input de ui/ es oscuro).

export function ReportProductFields({
  rows,
  suggestions,
  loading,
  error,
  needsRange,
  disabled,
  onChange,
}: {
  rows: ReportProductRow[];
  suggestions: Record<Field, string[]>;
  loading: boolean;
  error: string | null;
  /** Sin fechas ni campañas no se busca: serían todas las llamadas del cliente. */
  needsRange: boolean;
  disabled?: boolean;
  onChange: (key: string, field: Field, value: string) => void;
}) {
  const missing = rows.filter((r) => !r.bot.trim()).length;
  const listId = (field: Field) => `report-suggestions-${field}`;

  let body: React.ReactNode;
  if (needsRange) {
    body = <p className="text-sm text-slate-500">Elegí fechas o campañas para ver qué productos entran en el reporte.</p>;
  } else if (error) {
    body = <p className="text-sm text-red-600">{error}</p>;
  } else if (loading && !rows.length) {
    body = <p className="text-sm text-slate-500">Buscando los productos de estas llamadas…</p>;
  } else if (!rows.length) {
    body = <p className="text-sm text-slate-500">No hay llamadas con estos filtros.</p>;
  } else {
    body = (
      <div className={`space-y-3 ${loading ? 'opacity-60' : ''}`}>
        <div className="hidden md:grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,1fr)_6rem] gap-3 text-xs font-medium text-slate-500">
          <span>Producto</span>
          {FIELDS.map((f) => <span key={f.field}>{f.title}</span>)}
        </div>
        {rows.map((r) => {
          const empty = !r.bot.trim();
          return (
            <div
              key={r.key}
              className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.6fr)_minmax(0,1fr)_6rem] gap-3 items-start"
            >
              <div className="min-w-0 pt-1" title={r.agents.join('\n')}>
                <p className="text-sm font-medium text-slate-800 break-words">{r.label}</p>
                <p className="text-xs text-slate-500">
                  {nf.format(r.calls)} {r.calls === 1 ? 'llamada' : 'llamadas'}
                  {r.agents.length > 1 && ` · ${r.agents.length} versiones`}
                  {empty && <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">Sin completar</span>}
                </p>
              </div>
              {FIELDS.map(({ field, title, placeholder }) => (
                <Input
                  key={field}
                  aria-label={`${title} de ${r.label}`}
                  value={r[field]}
                  // Sin vertical escrita, sale la deducida del agente o la campaña.
                  placeholder={field === 'vertical' && r.vertical_auto ? `${r.vertical_auto} (automática)` : placeholder}
                  list={listId(field)}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => onChange(r.key, field, e.target.value)}
                  className={`border-slate-300 bg-white text-slate-700 placeholder:text-slate-400 focus-visible:ring-blue-500 ${empty && field === 'bot' ? 'border-amber-400' : ''}`}
                  disabled={disabled}
                />
              ))}
            </div>
          );
        })}
        {missing > 0 && (
          <p className="text-xs text-amber-700">
            {missing === 1 ? 'Un producto no tiene' : `${missing} productos no tienen`} nombre del bot: en esa columna va el nombre del agente de cada llamada.
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      {body}
      {FIELDS.map(({ field }) => (
        <datalist key={field} id={listId(field)}>
          {suggestions[field].map((v) => <option key={v} value={v} />)}
        </datalist>
      ))}
    </div>
  );
}
