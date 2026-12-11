import React from 'react';

interface TabItem<T extends string> {
  key: T;
  label: string;
  count?: number;
}

interface TabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (key: T) => void;
  label: string;
}

export const Tabs = <T extends string>({ items, value, onChange, label }: TabsProps<T>) => (
  <div role="tablist" aria-label={label} className="flex items-center gap-6 border-b border-line">
    {items.map((item) => {
      const active = item.key === value;
      return (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={active}
          onClick={() => onChange(item.key)}
          className={`-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 pb-3 pt-1 text-[13px] font-medium transition ${
            active ? 'border-accent text-accent' : 'border-transparent text-ink-3 hover:text-ink'
          }`}
        >
          {item.label}
          {typeof item.count === 'number' && (
            <span
              className={`rounded-full px-1.5 py-px font-mono text-[11px] tabular-nums ${
                active ? 'bg-accent-soft text-accent' : 'bg-canvas text-ink-3'
              }`}
            >
              {item.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);
