import React from 'react';
import { percent } from '../../lib/format';

interface RunRatioProps {
  summary: { total: number; passed: number; failed: number; flagged: number };
}

/** Compact pass / fail / flagged breakdown for a QC run. */
export const RunRatio: React.FC<RunRatioProps> = ({ summary }) => {
  if (summary.total === 0) return <span className="text-ink-4">-</span>;
  const { total, passed, failed, flagged } = summary;
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-1.5 w-24 overflow-hidden rounded-full bg-canvas" aria-hidden="true">
        <div className="bg-pass" style={{ width: `${percent(passed, total)}%` }} />
        <div className="bg-flag" style={{ width: `${percent(flagged, total)}%` }} />
        <div className="bg-fail" style={{ width: `${percent(failed, total)}%` }} />
      </div>
      <span className="font-mono text-[12px] tabular-nums text-ink-3">
        <span className="text-pass">{passed}</span>
        <span className="mx-0.5 text-ink-4">/</span>
        <span className="text-fail">{failed}</span>
        <span className="mx-0.5 text-ink-4">/</span>
        <span className="text-flag">{flagged}</span>
      </span>
    </div>
  );
};
