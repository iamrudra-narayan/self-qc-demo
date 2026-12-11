import React from 'react';
import { useApp } from '../../context/AppContext';

const BORDER: Record<string, string> = {
  success: 'border-pass/30',
  error: 'border-fail/30',
  warning: 'border-flag/30',
  info: 'border-accent/25',
};

const DOT: Record<string, string> = {
  success: 'bg-pass',
  error: 'bg-fail',
  warning: 'bg-flag',
  info: 'bg-accent',
};

export const Toaster: React.FC = () => {
  const { toasts } = useApp();
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-[360px] max-w-[calc(100vw-2.5rem)] flex-col gap-2"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`pointer-events-auto flex items-start gap-2.5 rounded-lg border bg-white px-4 py-3 text-[13px] text-ink-2 shadow-pop ${BORDER[t.type] ?? BORDER.info}`}
        >
          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[t.type] ?? DOT.info}`} aria-hidden="true" />
          <span className="leading-5">{t.text}</span>
        </div>
      ))}
    </div>
  );
};
