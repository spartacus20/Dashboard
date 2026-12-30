import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

// Desplegable con buscador y casillas, para elegir varios valores (agentes, campañas) en el
// modal de exportar de Grabaciones. Nada elegido = sin filtro ("Todos").

export interface MultiSelectOption {
  value: string;
  label: string;
  /** Segunda línea gris (ej. la fecha de la campaña). */
  hint?: string | null;
  /** Va arriba, separada del resto (ej. "Sin campaña"). */
  pinned?: boolean;
}

// Sin tildes ni mayúsculas: "activacion" encuentra "Activación".
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function MultiSelectFilter({
  options,
  value,
  onChange,
  allLabel,
  noun,
  icon,
  loading,
  disabled,
  searchPlaceholder = 'Buscar',
}: {
  options: MultiSelectOption[];
  value: string[];
  onChange: (value: string[]) => void;
  /** Texto con nada elegido, ej. "Todos los agentes". */
  allLabel: string;
  /** Singular y plural para el resumen, ej. ['agente', 'agentes']. */
  noun: [string, string];
  icon?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  searchPlaceholder?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(() => new Set(value), [value]);
  const visible = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    const found = options.filter((o) => {
      const text = fold(`${o.label} ${o.hint ?? ''}`);
      return words.every((w) => text.includes(w));
    });
    return [...found.filter((o) => o.pinned), ...found.filter((o) => !o.pinned)];
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    inputRef.current?.focus();
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const toggle = (v: string) => onChange(selected.has(v) ? value.filter((x) => x !== v) : [...value, v]);
  const allVisibleSelected = visible.length > 0 && visible.every((o) => selected.has(o.value));
  const toggleVisible = () => {
    const ids = new Set(visible.map((o) => o.value));
    onChange(allVisibleSelected ? value.filter((v) => !ids.has(v)) : [...new Set([...value, ...ids])]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!visible.length) return;
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : visible.length - 1)) % visible.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visible[active]) toggle(visible[active].value);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      if (query) setQuery('');
      else setOpen(false);
    }
  };

  const names = value.map((v) => options.find((o) => o.value === v)?.label ?? v);
  const summary = !value.length
    ? loading ? 'Cargando…' : allLabel
    : value.length === 1
      ? names[0]
      : `${value.length} ${noun[1]}: ${names.join(', ')}`;
  const isActive = value.length > 0;

  return (
    <div ref={rootRef} className="relative">
      <div
        className={cn(
          'flex h-10 items-center rounded-md border transition-colors',
          isActive ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-300 bg-white text-slate-700',
          disabled && 'opacity-60',
        )}
      >
        <button
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          title={summary}
          onClick={() => setOpen((o) => !o)}
          className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-md px-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {icon && <span className={cn('shrink-0', isActive ? 'text-blue-500' : 'text-slate-400')}>{icon}</span>}
          <span className="min-w-0 flex-1 truncate text-left">{summary}</span>
          {!isActive && <ChevronDown className={cn('h-4 w-4 shrink-0 opacity-60 transition-transform', open && 'rotate-180')} />}
        </button>
        {isActive && !disabled && (
          <button
            type="button"
            aria-label={`Quitar ${noun[1]} elegidos`}
            onClick={() => onChange([])}
            className="mr-1.5 rounded p-1 text-blue-500 hover:bg-blue-100 hover:text-blue-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-full min-w-[22rem] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onKeyDown}
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {visible.length > 0 && (
            <div className="mt-2 flex items-center justify-between px-1 text-xs">
              <button type="button" onClick={toggleVisible} className="font-medium text-blue-600 hover:text-blue-800">
                {allVisibleSelected ? 'Quitar los de la lista' : query ? 'Elegir los de la búsqueda' : 'Elegir todos'}
              </button>
              <span className="text-slate-400">
                {value.length ? `${value.length} de ${options.length}` : `Sin elegir = ${allLabel.toLowerCase()}`}
              </span>
            </div>
          )}

          <div ref={listRef} id={listId} role="listbox" aria-multiselectable className="mt-1 max-h-64 overflow-y-auto">
            {visible.map((o, i) => {
              const checked = selected.has(o.value);
              const lastPinned = o.pinned && !visible[i + 1]?.pinned && i < visible.length - 1;
              return (
                <div key={o.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={checked}
                    data-index={i}
                    tabIndex={-1}
                    title={o.label}
                    onMouseMove={() => setActive(i)}
                    onClick={() => toggle(o.value)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm',
                      i === active && 'bg-slate-100',
                      checked ? 'text-blue-700' : 'text-slate-700',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 shrink-0 items-center justify-center rounded border',
                        checked ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white',
                      )}
                    >
                      {checked && <Check className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      {/* Sin cortar: los nombres largos se distinguen por el final (V1.0, V1.5). */}
                      <span className="block break-words">{o.label}</span>
                      {o.hint && <span className="block text-xs text-slate-400">{o.hint}</span>}
                    </span>
                  </button>
                  {lastPinned && <div className="mx-2.5 my-1 border-t border-slate-100" />}
                </div>
              );
            })}
            {!visible.length && (
              <p className="px-3 py-6 text-center text-sm text-slate-400">
                {query ? `Nada coincide con “${query.trim()}”.` : loading ? 'Cargando…' : 'No hay opciones.'}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
