import React, { useMemo, useState } from 'react';
import { FileText, Search, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusPill } from '../../components/ui/StatusPill';
import { RunRatio } from '../../components/ui/RunRatio';
import { SlideOver } from '../../components/ui/SlideOver';
import { EmptyState } from '../../components/ui/EmptyState';
import { DateRangeFilter, DEFAULT_DATE_FILTER, matchesDateFilter } from '../../components/ui/DateRangeFilter';
import { Pagination } from '../../components/ui/Pagination';
import { cls } from '../../components/ui/styles';
import { formatDateTime, formatMb, percent } from '../../lib/format';
import type { QcRunStatus } from '../../types';

const STATUSES: QcRunStatus[] = ['QUEUED', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED'];

export const AdminRunsPage: React.FC = () => {
  const { qcRuns, cancelQcRun } = useApp();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'ALL' | QcRunStatus>('ALL');
  const [domain, setDomain] = useState('ALL');
  const [dateFilter, setDateFilter] = useState(DEFAULT_DATE_FILTER);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const domains = useMemo(() => Array.from(new Set(qcRuns.map((r) => r.domain))).sort(), [qcRuns]);

  const dateScoped = useMemo(
    () => qcRuns.filter((r) => matchesDateFilter(r.createdAt, dateFilter)),
    [qcRuns, dateFilter]
  );

  const q = query.trim().toLowerCase();
  const rows = useMemo(
    () =>
      dateScoped
        .filter((r) => {
          const matchQuery =
            !q || r.id.toLowerCase().includes(q) || r.userEmail.toLowerCase().includes(q) || r.checklistName.toLowerCase().includes(q);
          return matchQuery && (status === 'ALL' || r.status === status) && (domain === 'ALL' || r.domain === domain);
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [dateScoped, q, status, domain]
  );

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const completed = dateScoped.filter((r) => r.status === 'COMPLETED');
  const failed = dateScoped.filter((r) => r.status === 'FAILED').length;
  const inFlight = dateScoped.filter((r) => r.status === 'QUEUED' || r.status === 'PROCESSING').length;
  const checks = completed.reduce((s, r) => s + r.summary.total, 0);
  const flagged = completed.reduce((s, r) => s + r.summary.flagged, 0);

  const selected = qcRuns.find((r) => r.id === selectedId) ?? null;

  return (
    <div>
      <PageHeader
        breadcrumb="Monitoring"
        title="QC runs"
        description="Every run across all domains, with status, results and failure reasons."
        actions={
          <DateRangeFilter
            value={dateFilter}
            onChange={(next) => {
              setDateFilter(next);
              setPage(1);
            }}
          />
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="Runs in range" value={dateScoped.length} sub={`${qcRuns.length} total all time`} />
        <Stat label="In progress" value={inFlight} tone={inFlight > 0 ? 'text-accent' : undefined} />
        <Stat label="Failed (refunded)" value={failed} tone={failed > 0 ? 'text-fail' : undefined} />
        <Stat label="Checks flagged" value={`${percent(flagged, checks)}%`} tone="text-flag" />
      </div>

      <section className={cls.card}>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3">
          <div className="relative w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-4" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search run, user or checklist"
              aria-label="Search runs"
              className={`${cls.input} pl-8`}
            />
          </div>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as 'ALL' | QcRunStatus);
              setPage(1);
            }}
            className={`${cls.select} w-44`}
          >
            <option value="ALL">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by domain"
            value={domain}
            onChange={(e) => {
              setDomain(e.target.value);
              setPage(1);
            }}
            className={`${cls.select} w-48`}
          >
            <option value="ALL">All domains</option>
            {domains.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No runs match these filters" description="Clear the filters or widen the date range." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line bg-canvas/50">
                <tr>
                  <th className={cls.th}>Run</th>
                  <th className={cls.th}>User</th>
                  <th className={cls.th}>Checklist</th>
                  <th className={cls.th}>Drawings</th>
                  <th className={cls.th}>Results</th>
                  <th className={cls.th}>Status</th>
                  <th className={cls.th}>Started</th>
                  <th className={`${cls.th} text-right`}>Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {paged.map((r) => (
                  <tr key={r.id} className="hover:bg-canvas/50">
                    <td className={`${cls.td} font-mono text-[12px] font-medium text-ink`}>{r.id}</td>
                    <td className={cls.td}>
                      <div className="font-medium text-ink">{r.userName}</div>
                      <div className="font-mono text-[11px] text-ink-3">{r.userEmail}</div>
                    </td>
                    <td className={`${cls.td} max-w-[200px]`}>
                      <div className="truncate">{r.checklistName}</div>
                      <div className="font-mono text-[11px] text-ink-4">v{r.checklistVersion}</div>
                    </td>
                    <td className={`${cls.td} font-mono tabular-nums`}>{r.files.length}</td>
                    <td className={cls.td}>{r.status === 'COMPLETED' ? <RunRatio summary={r.summary} /> : <span className="text-ink-4">—</span>}</td>
                    <td className={cls.td}>
                      <StatusPill value={r.status} />
                    </td>
                    <td className={`${cls.td} whitespace-nowrap text-ink-3`}>{formatDateTime(r.createdAt)}</td>
                    <td className={`${cls.td} text-right`}>
                      <button type="button" onClick={() => setSelectedId(r.id)} className="text-[13px] font-medium text-accent hover:underline">
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={safePage}
          pageSize={pageSize}
          total={rows.length}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>

      <SlideOver
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        width="lg"
        title={selected?.id ?? ''}
        description={selected ? `${selected.checklistName} · v${selected.checklistVersion} · ${selected.domain}` : undefined}
        footer={
          selected && (selected.status === 'QUEUED' || selected.status === 'PROCESSING') ? (
            <button
              type="button"
              className={cls.btnDanger}
              onClick={() => {
                cancelQcRun(selected.id);
                setSelectedId(null);
              }}
            >
              <XCircle className="h-4 w-4" /> Cancel run and refund
            </button>
          ) : undefined
        }
      >
        {selected && (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <StatusPill value={selected.status} />
              <span className="text-[12px] text-ink-3">Started {formatDateTime(selected.createdAt)}</span>
            </div>

            {selected.error && (
              <div className="flex items-start gap-2.5 rounded-md border border-fail/25 bg-fail-soft px-3.5 py-2.5 text-[13px] leading-5 text-fail">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{selected.error}</span>
              </div>
            )}

            <dl className="grid grid-cols-2 gap-4 rounded-md border border-line bg-canvas/50 p-4 text-[13px]">
              <div>
                <dt className="text-[12px] text-ink-3">Submitted by</dt>
                <dd className="mt-0.5 font-medium text-ink">{selected.userName}</dd>
                <dd className="font-mono text-[11px] text-ink-3">{selected.userEmail}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Quota</dt>
                <dd className="mt-0.5 font-medium text-ink">{selected.countsTowardQuota ? 'Counted' : 'Refunded'}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Completed</dt>
                <dd className="mt-0.5 font-medium text-ink">{selected.completedAt ? formatDateTime(selected.completedAt) : '—'}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-ink-3">Checks</dt>
                <dd className="mt-0.5 font-mono font-medium text-ink">{selected.summary.total}</dd>
              </div>
            </dl>

            <section>
              <h3 className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-ink-3">Drawings</h3>
              {selected.files.length === 0 ? (
                <p className="text-[13px] text-ink-3">No files attached.</p>
              ) : (
                <ul className="divide-y divide-line rounded-md border border-line">
                  {selected.files.map((f) => (
                    <li key={f.id} className="flex items-center gap-3 px-3.5 py-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-fail" />
                      <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-ink">{f.fileName}</span>
                      <span className="font-mono text-[12px] text-ink-3">{formatMb(f.sizeMb)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {selected.itemResults.length > 0 && (
              <section>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-[12px] font-semibold uppercase tracking-wider text-ink-3">Results</h3>
                  <RunRatio summary={selected.summary} />
                </div>
                <ul className="divide-y divide-line rounded-md border border-line">
                  {selected.itemResults.map((r) => (
                    <li key={r.itemId} className="flex items-center gap-3 px-3.5 py-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-medium text-ink">{r.title}</div>
                        <div className="truncate text-[12px] text-ink-3">{r.remarks}</div>
                      </div>
                      <span className="font-mono text-[12px] tabular-nums text-ink-3">{r.confidence}%</span>
                      <StatusPill value={r.result} />
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </SlideOver>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: number | string; sub?: string; tone?: string }> = ({ label, value, sub, tone }) => (
  <div className={`${cls.card} p-5`}>
    <div className="text-[12px] font-medium text-ink-3">{label}</div>
    <div className={`mt-2 font-mono text-[26px] font-semibold tabular-nums ${tone ?? 'text-ink'}`}>{value}</div>
    {sub && <div className="mt-1 text-[12px] text-ink-3">{sub}</div>}
  </div>
);
