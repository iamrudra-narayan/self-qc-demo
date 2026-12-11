import React from 'react';

interface QuotaMeterProps {
  label: string;
  used: number;
  limit: number;
  resetText: string;
}

/** Usage against a limit. Turns amber at 80% and red at 100%. */
export const QuotaMeter: React.FC<QuotaMeterProps> = ({ label, used, limit, resetText }) => {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const bar = pct >= 100 ? 'bg-fail' : pct >= 80 ? 'bg-flag' : 'bg-accent';
  const remaining = Math.max(0, limit - used);

  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12px] font-medium uppercase tracking-wider text-ink-3">{label}</span>
        <span className="font-mono text-[12px] tabular-nums text-ink-3">{pct}%</span>
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="font-mono text-[24px] font-medium tabular-nums text-ink">{used}</span>
        <span className="font-mono text-[14px] tabular-nums text-ink-3">/ {limit}</span>
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-canvas" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className={`h-full rounded-full transition-all ${bar}`} style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-[12px] text-ink-3">
        <span>{remaining} left</span>
        <span>{resetText}</span>
      </div>
    </div>
  );
};
