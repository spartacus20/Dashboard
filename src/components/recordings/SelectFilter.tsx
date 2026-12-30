import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';
import { cn } from '../../lib/utils';

// Desplegable de un solo valor, con el mismo aspecto que MultiSelectFilter (modal de exportar de
// Grabaciones). Si se pasa defaultValue, elegir otro lo marca como filtro activo y la X lo vuelve atrás.

export interface SelectOption {
  value: string;
  label: string;
  /** Segunda línea gris (ej. "UTC−3 · ahora 10:32"). */
  hint?: string | null;
}

// Sin tildes ni mayúsculas: "espana" encuentra "España".
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Con pocas opciones el buscador sobra.
const SEARCH_FROM = 7;

export function SelectFilter({
  options,
  value,
  onChange,
  defaultValue,
  icon,
  disabled,
  searchPlaceholder = 'Buscar',
  ariaLabel,
}: {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  /** El valor "sin filtro": con otro elegido, se resalta y aparece la X para volver a este. */
  defaultValue?: string;
  icon?: ReactNode;
  disabled?: boolean;
  searchPlaceholder?: string;
  ariaLabel?: string;
}) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const searchable = options.length >= SEARCH_FROM;

  const visible = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return options.filter((o) => {
      const text = fold(`${o.label} ${o.hint ?? ''}`);
      return words.every((w) => text.includes(w));
    });
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    // Arranca parado en el elegido.
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    (searchable ? inputRef.current : listRef.current)?.focus();
    return () => document.removeEventListener('mousedown', onDown);
    // Solo al abrir: después manda el teclado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => { if (query) setActive(0); }, [query]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const close = () => { setOpen(false); setQuery(''); };
  const choose = (v: string) => { onChange(v); close(); };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!visible.length) return;
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : visible.length - 1)) % visible.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visible[active]) choose(visible[active].value);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      if (query) setQuery('');
      else close();
    }
  };

  const current = options.find((o) => o.value === value);
  const summary = current?.label ?? value;
  const isActive = defaultValue !== undefined && value !== defaultValue;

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
          aria-label={ariaLabel}
          title={summary}
          onClick={() => (open ? close() : setOpen(true))}
          className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-md px-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {icon && <span className={cn('shrink-0', isActive ? 'text-blue-500' : 'text-slate-400')}>{icon}</span>}
          <span className="min-w-0 flex-1 truncate text-left">{summary}</span>
          {!isActive && <ChevronDown className={cn('h-4 w-4 shrink-0 opacity-60 transition-transform', open && 'rotate-180')} />}
        </button>
        {isActive && !disabled && (
          <button
            type="button"
            aria-label="Volver al valor por defecto"
            onClick={() => onChange(defaultValue ?? value)}
            className="mr-1.5 rounded p-1 text-blue-500 hover:bg-blue-100 hover:text-blue-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-full min-w-[18rem] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          {searchable && (
            <div className="relative mb-1">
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
          )}

          <div
            ref={listRef}
            id={listId}
            role="listbox"
            tabIndex={searchable ? undefined : -1}
            onKeyDown={searchable ? undefined : onKeyDown}
            className="max-h-72 overflow-y-auto focus:outline-none"
          >
            {visible.map((o, i) => {
              const selected = o.value === value;
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-index={i}
                  tabIndex={-1}
                  onMouseMove={() => setActive(i)}
                  onClick={() => choose(o.value)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm',
                    i === active && 'bg-slate-100',
                    selected ? 'text-blue-700' : 'text-slate-700',
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className={cn('block break-words', selected && 'font-medium')}>{o.label}</span>
                    {o.hint && <span className="block text-xs text-slate-400">{o.hint}</span>}
                  </span>
                  {selected && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
                </button>
              );
            })}
            {!visible.length && (
              <p className="px-3 py-6 text-center text-sm text-slate-400">Nada coincide con “{query.trim()}”.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
