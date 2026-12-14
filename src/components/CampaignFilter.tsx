import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { Ban, Check, ChevronDown, Layers, Megaphone, Search, X } from 'lucide-react';
import type { CallCampaign } from '../services/api/calls';
import { NO_CAMPAIGN, campaignDate, campaignName } from '../hooks/useCallCampaigns';
import { cn } from '../lib/utils';

// Filtro por campaña con buscador. CampaignList es la lista con el campo de búsqueda;
// CampaignFilter la muestra en un desplegable (Dashboard). En Grabaciones la lista va suelta
// dentro del panel de filtros, que ya es un desplegable y recortaría a otro.
// value: '' = todas, NO_CAMPAIGN = sin campaña, o el id.

// Sin tildes ni mayúsculas: "normalizacion" encuentra "NORMALIZACIÓN".
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

interface CampaignListProps {
  campaigns: CallCampaign[];
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  onEscape?: () => void;
  listClassName?: string;
}

interface Item {
  value: string;
  name: string;
  date: string | null;
  kind: 'all' | 'none' | 'campaign';
}

export function CampaignList({ campaigns, value, onChange, autoFocus, onEscape, listClassName }: CampaignListProps) {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<Item[]>(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    const found = campaigns
      .map((c): Item => ({ value: c.id, name: campaignName(c), date: campaignDate(c), kind: 'campaign' }))
      // Todas las palabras, en cualquier orden, en el nombre o la fecha.
      .filter((i) => {
        const text = fold(`${i.name} ${i.date ?? ''}`);
        return words.every((w) => text.includes(w));
      });
    if (words.length) return found;
    return [
      { value: '', name: 'Todas las campañas', date: null, kind: 'all' },
      { value: NO_CAMPAIGN, name: 'Sin campaña', date: null, kind: 'none' },
      ...found,
    ];
  }, [campaigns, query]);

  useEffect(() => { if (autoFocus) inputRef.current?.focus(); }, [autoFocus]);

  // Al abrir, arranca en la elegida; al buscar, en el primer resultado.
  useEffect(() => {
    setActive(query ? 0 : Math.max(0, items.findIndex((i) => i.value === value)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, campaigns]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      setActive((i) => (i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[active]) onChange(items[active].value);
    } else if (e.key === 'Escape') {
      e.stopPropagation();
      if (query) setQuery('');
      else onEscape?.();
    }
  };

  return (
    <div>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={items[active] ? `${listId}-${active}` : undefined}
          aria-label="Buscar campaña"
          placeholder="Buscar por nombre o fecha"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-100"
        />
        {query && (
          <button
            type="button"
            aria-label="Borrar búsqueda"
            onClick={() => { setQuery(''); inputRef.current?.focus(); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div ref={listRef} id={listId} role="listbox" aria-label="Campañas" className={cn('mt-2 max-h-64 overflow-y-auto', listClassName)}>
        {items.map((item, i) => {
          const selected = item.value === value;
          const Icon = item.kind === 'all' ? Layers : item.kind === 'none' ? Ban : Megaphone;
          return (
            <div key={item.value || 'all'}>
              <button
                type="button"
                id={`${listId}-${i}`}
                data-index={i}
                role="option"
                aria-selected={selected}
                tabIndex={-1}
                title={item.name}
                onMouseMove={() => setActive(i)}
                onClick={() => onChange(item.value)}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm',
                  i === active ? 'bg-slate-100' : '',
                  selected ? 'font-medium text-blue-700' : 'text-slate-700',
                )}
              >
                <Icon className={cn('h-4 w-4 shrink-0', selected ? 'text-blue-500' : 'text-slate-400')} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{item.name}</span>
                  {item.date && <span className="block text-xs font-normal text-slate-400">{item.date}</span>}
                </span>
                {selected && <Check className="h-4 w-4 shrink-0 text-blue-600" />}
              </button>
              {item.kind === 'none' && campaigns.length > 0 && <div className="mx-2.5 my-1 border-t border-slate-100" />}
            </div>
          );
        })}
        {!items.length && (
          <p className="px-3 py-6 text-center text-sm text-slate-400">Ninguna campaña coincide con “{query.trim()}”.</p>
        )}
      </div>
    </div>
  );
}

export function CampaignFilter({
  campaigns,
  value,
  onChange,
  className,
}: Pick<CampaignListProps, 'campaigns' | 'value' | 'onChange'> & { className?: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const close = () => { setOpen(false); triggerRef.current?.focus(); };
  const selected = campaigns.find((c) => c.id === value);
  const label = value === NO_CAMPAIGN ? 'Sin campaña' : selected ? campaignName(selected) : 'Todas las campañas';
  const isActive = value !== '';

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <div
        className={cn(
          'flex h-10 items-center rounded-lg border shadow-sm transition-colors',
          isActive ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
        )}
      >
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Campaña: ${label}`}
          title={label}
          onClick={() => setOpen((o) => !o)}
          className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-lg px-3 text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <Megaphone className={cn('h-4 w-4 shrink-0', isActive ? 'text-blue-500' : 'text-slate-400')} />
          <span className="min-w-0 flex-1 truncate text-left">{label}</span>
          {!isActive && <ChevronDown className={cn('h-4 w-4 shrink-0 opacity-60 transition-transform', open && 'rotate-180')} />}
        </button>
        {isActive && (
          <button
            type="button"
            aria-label="Quitar filtro de campaña"
            onClick={() => { onChange(''); close(); }}
            className="mr-1.5 rounded-md p-1 text-blue-500 hover:bg-blue-100 hover:text-blue-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-1.5 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-2 shadow-xl">
          <CampaignList
            campaigns={campaigns}
            value={value}
            autoFocus
            onEscape={close}
            onChange={(v) => { onChange(v); close(); }}
          />
        </div>
      )}
    </div>
  );
}
