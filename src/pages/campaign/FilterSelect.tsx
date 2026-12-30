import type { ReactNode } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/utils';

// Desplegable de filtro claro (el Select de components/ui es el oscuro del panel).
// Radix no admite value '' en un ítem: la opción "todos" usa ALL.

export const ALL = '__all__';

export interface FilterOption {
  value: string;
  label: string;
  /** Punto de color a la izquierda (clase bg-*). */
  dot?: string;
  /** Texto chico a la derecha, p. ej. la cantidad. No se muestra en el botón. */
  hint?: ReactNode;
}

export function FilterSelect({
  value,
  onChange,
  options,
  icon,
  ariaLabel,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: FilterOption[];
  icon?: ReactNode;
  ariaLabel: string;
  className?: string;
}) {
  const active = value !== ALL;
  const current = options.find((o) => o.value === value);
  return (
    <SelectPrimitive.Root value={value} onValueChange={onChange}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={cn(
          'group inline-flex h-9 max-w-[18rem] items-center gap-2 rounded-lg border px-3 text-sm font-medium shadow-sm transition-colors',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1',
          active
            ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
          className,
        )}
      >
        {current?.dot && active ? (
          <span className={cn('h-2 w-2 shrink-0 rounded-full', current.dot)} />
        ) : (
          icon && <span className={cn('shrink-0', active ? 'text-blue-500' : 'text-slate-400')}>{icon}</span>
        )}
        <span className="truncate">
          <SelectPrimitive.Value />
        </span>
        <SelectPrimitive.Icon asChild>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-60 transition-transform group-data-[state=open]:rotate-180" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={6}
          align="start"
          className={cn(
            'z-50 max-h-[min(24rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-700 shadow-lg',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2',
          )}
        >
          <SelectPrimitive.Viewport className="p-1">
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={o.value}
                className={cn(
                  'relative flex cursor-pointer select-none items-center gap-2 rounded-lg py-2 pl-3 pr-8 text-sm outline-none',
                  'data-[highlighted]:bg-slate-100 data-[state=checked]:font-medium data-[state=checked]:text-blue-700',
                  'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
                )}
              >
                {o.dot && <span className={cn('h-2 w-2 shrink-0 rounded-full', o.dot)} />}
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                {o.hint != null && <span className="ml-auto pl-4 text-xs tabular-nums text-slate-400">{o.hint}</span>}
                <SelectPrimitive.ItemIndicator className="absolute right-2.5 flex items-center">
                  <Check className="h-4 w-4 text-blue-600" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
