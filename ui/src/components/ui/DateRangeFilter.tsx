import React from 'react';
import { Calendar } from 'lucide-react';
import { cls } from './styles';

export type DatePreset = 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'CUSTOM';

export interface DateFilterValue {
  preset: DatePreset;
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
}

export const DEFAULT_DATE_FILTER: DateFilterValue = { preset: 'ALL', from: '', to: '' };

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

export const matchesDateFilter = (iso: string, filter: DateFilterValue): boolean => {
  if (filter.preset === 'ALL') return true;
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return true;
  const now = new Date();

  if (filter.preset === 'TODAY') {
    return target >= startOfDay(now) && target <= endOfDay(now);
  }
  if (filter.preset === 'THIS_WEEK') {
    const day = now.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    const monday = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday));
    const sunday = endOfDay(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6));
    return target >= monday && target <= sunday;
  }
  if (filter.preset === 'THIS_MONTH') {
    return target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth();
  }
  if (filter.preset === 'CUSTOM') {
    if (filter.from) {
      const [y, m, d] = filter.from.split('-').map(Number);
      if (target < new Date(y, m - 1, d, 0, 0, 0, 0)) return false;
    }
    if (filter.to) {
      const [y, m, d] = filter.to.split('-').map(Number);
      if (target > new Date(y, m - 1, d, 23, 59, 59, 999)) return false;
    }
    return true;
  }
  return true;
};

interface DateRangeFilterProps {
  value: DateFilterValue;
  onChange: (next: DateFilterValue) => void;
}

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({ value, onChange }) => (
  <div className="flex flex-wrap items-center gap-2">
    <div className="relative">
      <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
      <select
        aria-label="Filter by date range"
        value={value.preset}
        onChange={(e) => {
          const preset = e.target.value as DatePreset;
          onChange({ preset, from: preset === 'CUSTOM' ? value.from : '', to: preset === 'CUSTOM' ? value.to : '' });
        }}
        className={`${cls.select} w-40 pl-8`}
      >
        <option value="ALL">All time</option>
        <option value="TODAY">Today</option>
        <option value="THIS_WEEK">This week</option>
        <option value="THIS_MONTH">This month</option>
        <option value="CUSTOM">Custom date</option>
      </select>
    </div>

    {value.preset === 'CUSTOM' && (
      <div className="flex items-center gap-1.5">
        <input
          type="date"
          aria-label="From date"
          value={value.from}
          onChange={(e) => onChange({ ...value, from: e.target.value })}
          className={`${cls.input} w-36 font-mono text-[12px]`}
        />
        <span className="text-[12px] text-ink-4">to</span>
        <input
          type="date"
          aria-label="To date"
          value={value.to}
          onChange={(e) => onChange({ ...value, to: e.target.value })}
          className={`${cls.input} w-36 font-mono text-[12px]`}
        />
      </div>
    )}
  </div>
);
