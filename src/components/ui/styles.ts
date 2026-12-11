/** Shared Tailwind class recipes so every screen uses the same controls. */
const control =
  'h-9 w-full rounded-md border border-line-strong bg-white px-3 text-[13px] text-ink placeholder:text-ink-4 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15 disabled:cursor-not-allowed disabled:bg-canvas disabled:text-ink-3';

export const cls = {
  card: 'rounded-lg border border-line bg-white shadow-panel',
  cardHead: 'flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5',
  cardTitle: 'text-[14px] font-semibold text-ink',
  cardBody: 'px-5 py-4',

  btnPrimary:
    'inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md bg-accent px-3.5 text-[13px] font-medium text-white shadow-sm transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40',
  btnSecondary:
    'inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-line-strong bg-white px-3.5 text-[13px] font-medium text-ink-2 transition hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40',
  btnGhost:
    'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[13px] font-medium text-ink-3 transition hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-40',
  btnDanger:
    'inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-fail/25 bg-white px-3 text-[13px] font-medium text-fail transition hover:bg-fail-soft disabled:cursor-not-allowed disabled:opacity-40',

  input: control,
  select: `${control} pr-8`,
  textarea:
    'w-full rounded-md border border-line-strong bg-white px-3 py-2 text-[13px] text-ink placeholder:text-ink-4 transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/15',

  th: 'whitespace-nowrap px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-3',
  td: 'px-4 py-3 align-middle text-[13px] text-ink-2',
  mono: 'font-mono tabular-nums',
  tabBtn:
    'relative -mb-px whitespace-nowrap border-b-2 px-1 pb-3 text-[13px] font-medium transition',
};
