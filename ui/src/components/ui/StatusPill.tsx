import React from 'react';
import { humanize } from '../../lib/format';

export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASS: Record<Tone, string> = {
  success: 'bg-pass-soft text-pass',
  warning: 'bg-flag-soft text-flag',
  danger: 'bg-fail-soft text-fail',
  info: 'bg-accent-soft text-accent',
  neutral: 'bg-canvas text-ink-3 ring-1 ring-inset ring-line',
};

const DOT_CLASS: Record<Tone, string> = {
  success: 'bg-pass',
  warning: 'bg-flag',
  danger: 'bg-fail',
  info: 'bg-accent',
  neutral: 'bg-ink-4',
};

const TONE_BY_VALUE: Record<string, Tone> = {
  ACTIVE: 'success',
  COMPLETED: 'success',
  PASS: 'success',
  PUBLISHED: 'success',
  ALLOWED: 'success',
  PENDING_APPROVAL: 'warning',
  PENDING_EMAIL: 'warning',
  FLAGGED: 'warning',
  DRAFT: 'neutral',
  QUEUED: 'info',
  PROCESSING: 'info',
  FAILED: 'danger',
  FAIL: 'danger',
  REJECTED: 'danger',
  SUSPENDED: 'danger',
  BLOCKED: 'danger',
  CRITICAL: 'danger',
  ERROR: 'danger',
  WARNING: 'warning',
  CANCELLED: 'neutral',
  SUPER_ADMIN: 'info',
  USER: 'neutral',
  STANDARD: 'info',
  DOMAIN: 'info',
  UNLIMITED: 'info',
  LIMITED: 'neutral',
};

interface StatusPillProps {
  value: string;
  label?: string;
  tone?: Tone;
}

export const StatusPill: React.FC<StatusPillProps> = ({ value, label, tone }) => {
  const resolved = tone ?? TONE_BY_VALUE[value] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${TONE_CLASS[resolved]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASS[resolved]}`} aria-hidden="true" />
      {label ?? humanize(value)}
    </span>
  );
};
